import type { AnswerEntry, PromptAnswerSheet } from "./types";

export interface IndexedPrompt {
  exactMap: Map<string, AnswerEntry>;
  aliasList: Array<{ key: string; entry: AnswerEntry }>;
  gem: string;
}

const GLOBAL_NICKNAMES: Record<string, string[]> = {
  "virat kohli": ["vk", "chiku", "king kohli"],
  "ms dhoni": ["msd", "mahi", "thala", "mahendra singh dhoni"],
  "rohit sharma": ["hitman", "ro"],
  "ab de villiers": ["abd", "ab", "mr 360"],
  "suryakumar yadav": ["sky", "surya"],
  "jasprit bumrah": ["boom", "jassi"],
  "ravindra jadeja": ["jaddu", "sir jadeja"],
  "bhuvneshwar kumar": ["bhuvi"],
  "dinesh karthik": ["dk"],
  "kl rahul": ["kl", "kannur lokesh rahul"],
  "yuvraj singh": ["yuvi"],
  "harbhajan singh": ["bhajji"],
  "sourav ganguly": ["dada", "prince of kolkata"],
  "sachin tendulkar": ["sachin", "srt", "little master", "master blaster"],
  "virender sehwag": ["viru"],
  "rahul dravid": ["the wall", "jammy"],
  "vvs laxman": ["vvs"],
  "anil kumble": ["jumbo"],
  "zaheer khan": ["zak"],
  "shikhar dhawan": ["gabbar"],
  "suresh raina": ["chinna thala"],
  "rishabh pant": ["rp", "spidey"],
  "hardik pandya": ["hp", "kung fu pandya"],
  "axar patel": ["bapu"],
  "mohammed siraj": ["dsp", "miyan"],
  "yuzvendra chahal": ["yuzi"],
  "ravichandran ashwin": ["ash", "r ashwin"],
  "sanju samson": ["sanju"],
  "ruturaj gaikwad": ["rutu"],
  "adam gilchrist": ["gilly"],
  "ricky ponting": ["punter"],
  "shane warne": ["warnie"],
  "glenn maxwell": ["maxi", "big show"],
  "david warner": ["bull"],
  "muttiah muralitharan": ["murali"],
  "kumar sangakkara": ["sanga"],
  "mahela jayawardene": ["mahela"],
  "lasith malinga": ["slinga"],
  "kane williamson": ["kanos"],
  "brendon mccullum": ["baz"],
  "ross taylor": ["rosscoe"],
  "daniel vettori": ["dan vettori"],
  "faf du plessis": ["faf"],
  "quinton de kock": ["qdk", "quinny"],
  "kagiso rabada": ["kg"],
  "dale steyn": ["steyn gun"],
  "kieron pollard": ["polly"],
  "dwayne bravo": ["dj bravo", "dj"],
  "andre russell": ["dre russ"],
  "chris gayle": ["universe boss"],
  "sunil narine": ["sunny"],
  "kevin pietersen": ["kp"],
  "andrew flintoff": ["freddie"],
  "james anderson": ["jimmy", "jimmy anderson"],
  "stuart broad": ["broady"],
  "jos buttler": ["jos"],
  "ben stokes": ["stokesy"],
  "joe root": ["rooty"],
  "shaheen shah afridi": ["shaheen", "shaheen afridi"],
  "shahid afridi": ["boom boom"],
  "shoaib akhtar": ["rawalpindi express"],
  "inzamam ul haq": ["inzi"],
  "mustafizur rahman": ["fizz", "the fizz"],
  "shakib al hasan": ["shakib"],
};

export function normalizeGuess(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildPromptIndex(sheet: PromptAnswerSheet): IndexedPrompt {
  const exactMap = new Map<string, AnswerEntry>();
  const singleTokenMap = new Map<string, AnswerEntry>();
  const aliasList: Array<{ key: string; entry: AnswerEntry }> = [];

  const registerFull = (key: string, entry: AnswerEntry) => {
    if (!key) return;
    const existing = exactMap.get(key);
    // For explicit full names / nicknames, keep the higher-scoring entry
    if (!existing || entry.tier > existing.tier) {
      exactMap.set(key, entry);
    }
    aliasList.push({ key, entry });
  };

  const registerSingleToken = (token: string, entry: AnswerEntry) => {
    if (!token || token.length < 3) return;
    const existing = singleTokenMap.get(token);
    // If two valid answers share a first or last name (e.g., two Sharmas),
    // resolve bare single-name guesses to the MORE COMMON player (lower tier)
    if (!existing || entry.tier < existing.tier) {
      singleTokenMap.set(token, entry);
    }
  };

  for (const entry of sheet.answers) {
    const normCanonical = normalizeGuess(entry.canonicalName);
    const extraNicknames = GLOBAL_NICKNAMES[normCanonical] ?? [];
    const allKeys = new Set([
      normCanonical,
      ...entry.aliases.map(normalizeGuess),
      ...extraNicknames.map(normalizeGuess),
    ]);

    for (const key of allKeys) {
      registerFull(key, entry);
    }

    const parts = normCanonical.split(" ");
    if (parts.length >= 2) {
      const first = parts[0];
      const last = parts[parts.length - 1];
      registerFull(`${first[0]} ${last}`, entry);
      registerFull(`${last} ${first}`, entry);
      registerSingleToken(first, entry);
      registerSingleToken(last, entry);
    }
  }

  for (const [token, entry] of singleTokenMap.entries()) {
    if (!exactMap.has(token)) {
      exactMap.set(token, entry);
      aliasList.push({ key: token, entry });
    }
  }

  return { exactMap, aliasList, gem: sheet.gem };
}

function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  const lenDiff = Math.abs(a.length - b.length);
  if (lenDiff > maxDist) return maxDist + 1;

  const prev = new Int16Array(b.length + 1);
  const curr = new Int16Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ai = a.charCodeAt(i - 1);

    for (let j = 1; j <= b.length; j++) {
      const cost = ai === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      const val = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return maxDist + 1;
    prev.set(curr);
  }
  return prev[b.length];
}

export function matchGuess(rawGuess: string, index: IndexedPrompt): AnswerEntry | null {
  const norm = normalizeGuess(rawGuess);
  if (norm.length < 2) return null;

  const exact = index.exactMap.get(norm);
  if (exact) return exact;

  // Never fuzzy-match 2-letter acronyms (avoids "vk" matching wrong 2-letter initials)
  if (norm.length < 3) return null;

  const maxEdits = norm.length < 7 ? 1 : 2;
  let bestEntry: AnswerEntry | null = null;
  let bestDist = maxEdits + 1;

  for (const { key, entry } of index.aliasList) {
    if (key.length < 3) continue;
    const dist = boundedLevenshtein(norm, key, maxEdits);
    if (dist < bestDist || (dist === bestDist && bestEntry && entry.tier > bestEntry.tier)) {
      bestDist = dist;
      bestEntry = entry;
      if (bestDist === 1) break;
    }
  }
  return bestDist <= maxEdits ? bestEntry : null;
}