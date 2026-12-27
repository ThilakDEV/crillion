import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";

const CACHE_DIR = path.resolve("pipeline/cache");
const OUT_DIR = path.resolve("pipeline/out");
fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// Wikidata blocks generic "example.com" contacts with HTTP 403
const HEADERS = {
  "User-Agent": "CrillionCricketTrivia/1.0 (https://crillion.pages.dev)",
};

const CRICSHEET_ZIPS = {
  IPL: "https://cricsheet.org/downloads/ipl_json.zip",
  Test: "https://cricsheet.org/downloads/tests_male_json.zip",
  ODI: "https://cricsheet.org/downloads/odis_male_json.zip",
  T20I: "https://cricsheet.org/downloads/t20s_male_json.zip",
};

const PEOPLE_CSV_URL = "https://cricsheet.org/register/people.csv";
const NAMES_CSV_URL = "https://cricsheet.org/register/names.csv";

const TEAM_ALIASES = {
  "Royal Challengers Bangalore": "Royal Challengers Bengaluru",
  "Delhi Daredevils": "Delhi Capitals",
  "Kings XI Punjab": "Punjab Kings",
  "Rising Pune Supergiants": "Rising Pune Supergiant",
};
const TOP_10_TEAMS = new Set([
  "India",
  "Australia",
  "England",
  "South Africa",
  "New Zealand",
  "Pakistan",
  "Sri Lanka",
  "West Indies",
  "Bangladesh",
  "Afghanistan",
]);

const TOP_20_TEAMS = new Set([
  ...TOP_10_TEAMS,
  "Ireland",
  "Zimbabwe",
  "Netherlands",
  "Scotland",
  "Namibia",
  "United Arab Emirates",
  "Nepal",
  "United States of America",
  "Oman",
  "Papua New Guinea",
]);

const TARGET_TOTAL_QUESTIONS = 500;
const MIN_ANSWERS = 12;
const MAX_ANSWERS = 250;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalize(str) {
  return str
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];
  const splitLine = (line) => {
    const cols = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cols.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    return cols;
  };
  const headers = splitLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (vals[idx] ?? "").trim();
    });
    return row;
  });
}

async function downloadCached(url, filename) {
  const dest = path.join(CACHE_DIR, filename);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    return dest;
  }
  console.log(`Downloading ${url}...`);
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return dest;
}

async function loadPeopleRegister() {
  const peoplePath = await downloadCached(PEOPLE_CSV_URL, "people.csv");
  const namesPath = await downloadCached(NAMES_CSV_URL, "names.csv");

  const people = new Map();
  for (const row of parseCsv(fs.readFileSync(peoplePath, "utf8"))) {
    const pid = row.identifier;
    if (!pid) continue;
    people.set(pid, {
      id: pid,
      cricsheetName: row.name,
      uniqueName: row.unique_name || row.name,
      cricinfoId: row.key_cricinfo || "",
    });
  }

  const extraNames = new Map();
  for (const row of parseCsv(fs.readFileSync(namesPath, "utf8"))) {
    const pid = row.identifier;
    const n = row.name;
    if (!pid || !n) continue;
    if (!extraNames.has(pid)) extraNames.set(pid, new Set());
    extraNames.get(pid).add(n);
  }

  return { people, extraNames };
}

async function parseCricsheet() {
  const matchesPlayed = new Map();
  const buckets = new Map();
  const iplTeamsByPlayer = new Map();

  const addBucket = (key, category, question, pid) => {
    if (!buckets.has(key)) {
      buckets.set(key, { category, question, pids: new Set() });
    }
    buckets.get(key).pids.add(pid);
  };

  for (const [fmt, url] of Object.entries(CRICSHEET_ZIPS)) {
    const zipPath = await downloadCached(url, `${fmt.toLowerCase()}_json.zip`);
    console.log(`Parsing ${path.basename(zipPath)}...`);
    const zip = new AdmZip(zipPath);

    for (const entry of zip.getEntries()) {
      if (!entry.entryName.endsWith(".json")) continue;
      const match = JSON.parse(entry.getData().toString("utf8"));
      const info = match.info ?? {};
      const registry = info.registry?.people ?? {};
      const teams = (info.teams ?? []).map((t) => TEAM_ALIASES[t] ?? t);

      for (const [teamName, roster] of Object.entries(info.players ?? {})) {
        const normTeam = TEAM_ALIASES[teamName] ?? teamName;
        for (const pname of roster) {
          const pid = registry[pname];
          if (!pid) continue;
          matchesPlayed.set(pid, (matchesPlayed.get(pid) ?? 0) + 1);

          if (fmt === "IPL") {
            if (!iplTeamsByPlayer.has(pid)) iplTeamsByPlayer.set(pid, new Set());
            iplTeamsByPlayer.get(pid).add(normTeam);
            addBucket(
              `ipl_team:${normTeam}`,
              "IPL Franchise",
              `Name a cricketer who has played for ${normTeam} in the IPL.`,
              pid
            );
          } else {
            addBucket(
              `intl_team:${fmt}:${normTeam}`,
              `${fmt} Cricket`,
              `Name a player who represented ${normTeam} in Men's ${fmt}s.`,
              pid
            );
          }
        }
      }

      for (const pom of info.player_of_match ?? []) {
        const pid = registry[pom];
        if (pid && (fmt === "IPL" || fmt === "ODI" || fmt === "Test")) {
          addBucket(
            `pom:${fmt}`,
            `${fmt} Stars`,
            `Name a player who won Player of the Match in a Men's ${fmt} match.`,
            pid
          );
        }
      }

      for (const inning of match.innings ?? []) {
        const batTeam = TEAM_ALIASES[inning.team] ?? inning.team ?? "";
        const oppTeam = teams.find((t) => t !== batTeam) ?? "";
        const runsByBatter = new Map();
        const wktsByBowler = new Map();

        for (const over of inning.overs ?? []) {
          for (const del of over.deliveries ?? []) {
            if (del.batter) {
              runsByBatter.set(del.batter, (runsByBatter.get(del.batter) ?? 0) + (del.runs?.batter ?? 0));
            }
            for (const w of del.wickets ?? []) {
              if (!["run out", "retired hurt", "retired out", "obstructing the field"].includes(w.kind)) {
                wktsByBowler.set(del.bowler, (wktsByBowler.get(del.bowler) ?? 0) + 1);
              }
            }
          }
        }

        for (const [bname, rTotal] of runsByBatter.entries()) {
          const pid = registry[bname];
          if (!pid) continue;

          // 1. Existing century checks (keep intact)
          if (fmt === "IPL" && rTotal >= 100) {
            addBucket("ipl_100", "IPL Records", "Name a batter who has scored an IPL century.", pid);
            addBucket(
              `ipl_100_team:${batTeam}`,
              "IPL Records",
              `Name a batter who scored an IPL century for ${batTeam}.`,
              pid
            );
          } else if (fmt === "Test" && rTotal >= 100 && oppTeam) {
            addBucket(
              `test_100_vs:${oppTeam}`,
              "Test Cricket",
              `Name a batter who scored a Test century against ${oppTeam}.`,
              pid
            );
          } else if (fmt === "ODI" && rTotal >= 100 && oppTeam) {
            addBucket(
              `odi_100_vs:${oppTeam}`,
              "ODI Cricket",
              `Name a batter who scored an ODI century against ${oppTeam}.`,
              pid
            );
          }

          // 2. NEW: Half-century buckets for IPL teams & Top 10 ODI opponents
          if (fmt === "IPL" && rTotal >= 50) {
            addBucket(
              `ipl_50_team:${batTeam}`,
              "IPL Batting",
              `Name a batter who scored an IPL fifty (50+) for ${batTeam}.`,
              pid
            );
          } else if (fmt === "ODI" && rTotal >= 50 && TOP_10_TEAMS.has(oppTeam)) {
            addBucket(
              `odi_50_vs:${oppTeam}`,
              "ODI Batting",
              `Name a batter who scored an ODI fifty (50+) against ${oppTeam}.`,
              pid
            );
          }
        }

        for (const [wname, wTotal] of wktsByBowler.entries()) {
          const pid = registry[wname];
          if (!pid) continue;
          if (fmt === "IPL" && wTotal >= 4) {
            addBucket("ipl_4w", "IPL Bowling", "Name a bowler who took a 4-wicket haul in an IPL match.", pid);
          } else if (fmt === "Test" && wTotal >= 5 && oppTeam) {
            addBucket(
              `test_5w_vs:${oppTeam}`,
              "Test Bowling",
              `Name a bowler who took a Test 5-wicket haul against ${oppTeam}.`,
              pid
            );
          } else if (fmt === "ODI" && wTotal >= 5) {
            addBucket("odi_5w", "ODI Bowling", "Name a bowler who took a 5-wicket haul in a Men's ODI.", pid);
          } else if (fmt === "T20I" && wTotal >= 4) {
            addBucket("t20i_4w", "T20I Bowling", "Name a bowler who took a 4-wicket haul in a Men's T20I.", pid);
          }
        }
      }
    }
  }

  const allIplTeams = Array.from(
    new Set(Array.from(iplTeamsByPlayer.values()).flatMap((s) => Array.from(s)))
  ).sort();

  for (let i = 0; i < allIplTeams.length; i++) {
    for (let j = i + 1; j < allIplTeams.length; j++) {
      const t1 = allIplTeams[i];
      const t2 = allIplTeams[j];
      const shared = new Set();
      for (const [pid, teams] of iplTeamsByPlayer.entries()) {
        if (teams.has(t1) && teams.has(t2)) shared.add(pid);
      }
      if (shared.size >= MIN_ANSWERS && shared.size <= MAX_ANSWERS) {
        buckets.set(`ipl_both:${t1}:${t2}`, {
          category: "IPL Crossover",
          question: `Name a cricketer who played for both ${t1} and ${t2} in the IPL.`,
          pids: shared,
        });
      }
    }
  }

  return { matchesPlayed, buckets };
}

async function resolveWikidata(people, neededPids) {
  const cacheFile = path.join(CACHE_DIR, "wikidata_players.json");
  const cached = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};

  const cids = Array.from(
    new Set(
      Array.from(neededPids)
        .map((pid) => people.get(pid)?.cricinfoId ?? "")
        .filter((cid) => cid && !(cid in cached))
    )
  ).sort();

  if (cids.length > 0) {
    console.log(`Resolving ${cids.length} active players via Wikidata SPARQL...`);
    for (let i = 0; i < cids.length; i += 150) {
      const chunk = cids.slice(i, i + 150);
      const values = chunk.map((cid) => `"${cid}"`).join(" ");
      const query = `
        SELECT ?cid ?itemLabel ?article WHERE {
          VALUES ?cid { ${values} }
          ?item wdt:P2697 ?cid .
          OPTIONAL {
            ?article schema:about ?item ;
                     schema:isPartOf <https://en.wikipedia.org/> .
          }
          SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
        }
      `;
      try {
        const res = await fetch("https://query.wikidata.org/sparql", {
          method: "POST",
          headers: {
            ...HEADERS,
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/sparql-results+json",
          },
          body: new URLSearchParams({ query }).toString(),
        });

        if (!res.ok) {
          console.warn(`  Wikidata batch ${i / 150 + 1} returned HTTP ${res.status}; keeping fallback names for this batch.`);
          await sleep(2000);
          continue;
        }

        const json = await res.json();
        for (const cid of chunk) {
          if (!(cid in cached)) cached[cid] = null;
        }
        for (const row of json.results.bindings) {
          const cid = row.cid.value;
          const label = row.itemLabel.value;
          if (/^Q\d+$/.test(label)) continue;
          const articleUrl = row.article?.value ?? "";
          const wikiTitle = articleUrl.includes("/wiki/") ? articleUrl.split("/wiki/").pop() : "";
          cached[cid] = { fullName: label, wikiTitle };
        }
        fs.writeFileSync(cacheFile, JSON.stringify(cached, null, 2), "utf8");
        console.log(`  Resolved ${Math.min(i + 150, cids.length)}/${cids.length}...`);
      } catch (err) {
        console.warn(`  Wikidata network hiccup on batch ${i / 150 + 1}: ${err.message}`);
      }
      await sleep(1000);
    }
  }
  return cached;
}

async function fetchWikiViews(titles) {
  const cacheFile = path.join(CACHE_DIR, "wiki_views.json");
  const cached = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};

  const missing = titles.filter((t) => t && !(t in cached));
  if (missing.length > 0) {
    console.log(`Fetching 12-month Wikipedia pageviews for ${missing.length} players...`);
    for (let i = 0; i < missing.length; i++) {
      const title = missing[i];
      const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${title}/monthly/20251201/20261130`;
      try {
        const res = await fetch(url, { headers: HEADERS });
        if (res.ok) {
          const data = await res.json();
          cached[title] = (data.items ?? []).reduce((sum, it) => sum + (it.views ?? 0), 0);
        } else {
          cached[title] = 0;
        }
      } catch {
        cached[title] = 0;
      }

      if ((i + 1) % 100 === 0) {
        fs.writeFileSync(cacheFile, JSON.stringify(cached), "utf8");
        console.log(`  Cached ${i + 1}/${missing.length}...`);
      }
      await sleep(340);
    }
    fs.writeFileSync(cacheFile, JSON.stringify(cached), "utf8");
  }
  return cached;
}

async function main() {
  const { people, extraNames } = await loadPeopleRegister();
  const { matchesPlayed, buckets } = await parseCricsheet();

  const classifyBucketScope = (bucket) => {
    const q = bucket.question;
    if (bucket.category.startsWith("IPL") || q.includes("IPL")) return "top10_ipl";
    for (const t of TOP_10_TEAMS) {
      if (q.includes(t)) return "top10_ipl";
    }
    for (const t of TOP_20_TEAMS) {
      if (q.includes(t)) return "top20";
    }
    if (
      q.includes("Player of the Match in a Men's") ||
      q.includes("5-wicket haul in a Men's ODI") ||
      q.includes("4-wicket haul in a Men's T20I")
    ) {
      return "top10_ipl";
    }
    return "other";
  };

  const scopeRank = { top10_ipl: 0, top20: 1, other: 2 };

  const validBuckets = Array.from(buckets.values())
    .filter((b) => b.pids.size >= MIN_ANSWERS && b.pids.size <= MAX_ANSWERS)
    .map((b) => ({ ...b, teamScope: classifyBucketScope(b) }))
    .sort((a, b) => {
      if (scopeRank[a.teamScope] !== scopeRank[b.teamScope]) {
        return scopeRank[a.teamScope] - scopeRank[b.teamScope];
      }
      return Math.abs(a.pids.size - 45) - Math.abs(b.pids.size - 45);
    })
    .slice(0, TARGET_TOTAL_QUESTIONS);

  const neededPids = new Set(validBuckets.flatMap((b) => Array.from(b.pids)));
  const wikidata = await resolveWikidata(people, neededPids);

  const titlesToFetch = Array.from(
    new Set(
      Array.from(neededPids)
        .map((pid) => wikidata[people.get(pid)?.cricinfoId ?? ""]?.wikiTitle ?? "")
        .filter(Boolean)
    )
  ).sort();

  const wikiViews = await fetchWikiViews(titlesToFetch);

  const promptsPublic = [];
  const kvBulk = [];

  const GLOBAL_MAX_VIEWS = Math.log1p(2_000_000);
  const GLOBAL_MAX_MATCHES = Math.log1p(450);

  validBuckets.forEach((bucket, index) => {
    promptsPublic.push({
      id: qid,
      category: bucket.category,
      question: bucket.question,
      difficultyScore,
      teamScope: bucket.teamScope,
    });
    const qid = `q${String(index + 1).padStart(3, "0")}`;
    const playersForQ = [];

    for (const pid of bucket.pids) {
      const pMeta = people.get(pid);
      if (!pMeta) continue;
      const wd = wikidata[pMeta.cricinfoId] ?? {};
      const fullName = wd.fullName || pMeta.uniqueName || pMeta.cricsheetName;
      const views = wikiViews[wd.wikiTitle ?? ""] ?? 0;
      const matches = matchesPlayed.get(pid) ?? 1;
      const aliasSet = new Set([
        normalize(pMeta.cricsheetName),
        normalize(pMeta.uniqueName),
        ...Array.from(extraNames.get(pid) ?? []).map(normalize),
      ]);

      const globalFame =
        0.65 * Math.min(1, Math.log1p(views) / GLOBAL_MAX_VIEWS) +
        0.35 * Math.min(1, Math.log1p(matches) / GLOBAL_MAX_MATCHES);

      playersForQ.push({
        fullName,
        aliases: Array.from(aliasSet).filter(Boolean).sort(),
        views,
        matches,
        globalFame,
      });
    }

    const maxV = Math.max(...playersForQ.map((p) => Math.log1p(p.views)), 1);
    const maxM = Math.max(...playersForQ.map((p) => Math.log1p(p.matches)), 1);

    playersForQ.sort(
      (a, b) =>
        0.6 * (Math.log1p(b.views) / maxV) +
        0.4 * (Math.log1p(b.matches) / maxM) -
        (0.6 * (Math.log1p(a.views) / maxV) + 0.4 * (Math.log1p(a.matches) / maxM))
    );

    const n = playersForQ.length;
    const answers = playersForQ.map((p, rank) => {
      const pct = rank / Math.max(1, n - 1);
      let tier = 6;
      if (rank >= n - 2) tier = 10;
      else if (pct < 0.15) tier = 1;
      else if (pct < 0.35) tier = 3;
      else if (pct < 0.65) tier = 4;

      return {
        canonicalName: p.fullName,
        aliases: p.aliases,
        tier,
      };
    });

    // Compute true question difficulty (0.000 = easiest, 1.000 = hardest)
    const scarcityScore =
      1 -
      Math.min(
        1,
        Math.log1p(Math.max(0, n - MIN_ANSWERS)) / Math.log1p(MAX_ANSWERS - MIN_ANSWERS)
      );

    const top5Slice = playersForQ.slice(0, Math.min(5, n));
    const top5Fame =
      top5Slice.reduce((sum, p) => sum + p.globalFame, 0) / Math.max(1, top5Slice.length);

    const catLower = bucket.category.toLowerCase();
    let categoryOffset = 0;
    if (catLower.includes("franchise") || catLower.includes("stars")) {
      categoryOffset = -0.06;
    } else if (catLower.includes("crossover") || catLower.includes("bowling")) {
      categoryOffset = 0.06;
    }

    const rawDifficulty = 0.55 * scarcityScore + 0.35 * (1 - top5Fame) + categoryOffset;
    const difficultyScore = Number(Math.min(1, Math.max(0, rawDifficulty)).toFixed(3));

    promptsPublic.push({
      id: qid,
      category: bucket.category,
      question: bucket.question,
      difficultyScore,
    });

    kvBulk.push({
      key: `ans:${qid}`,
      value: JSON.stringify({ gem: answers[answers.length - 1].canonicalName, answers }),
    });
  });

  kvBulk.unshift({ key: "pool:prompts", value: JSON.stringify(promptsPublic) });
  const outFile = path.join(OUT_DIR, "kv_bulk.json");
  fs.writeFileSync(outFile, JSON.stringify(kvBulk), "utf8");
  console.log(`Done! Wrote ${promptsPublic.length} questions (${kvBulk.length} KV keys) to ${outFile}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});