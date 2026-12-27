import type { PromptPublic } from "../lib/types";

type DifficultyLevel = "gully" | "state" | "international" | "legendary";
type TeamScope = "top10_ipl" | "top20" | "other";

let cachedPool: PromptPublic[] | null = null;

const TOP_10_TEAMS = [
  "india",
  "australia",
  "england",
  "south africa",
  "new zealand",
  "pakistan",
  "sri lanka",
  "west indies",
  "bangladesh",
  "afghanistan",
];

const TOP_11_TO_20_TEAMS = [
  "ireland",
  "zimbabwe",
  "netherlands",
  "scotland",
  "namibia",
  "united arab emirates",
  "uae",
  "nepal",
  "united states of america",
  "usa",
  "oman",
  "papua new guinea",
  "png",
];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function classifyPromptScope(prompt: PromptPublic): { scope: TeamScope; isCrossover: boolean } {
  if (prompt.teamScope) {
    return {
      scope: prompt.teamScope,
      isCrossover: prompt.category.toLowerCase().includes("crossover"),
    };
  }

  const cat = prompt.category.toLowerCase();
  const q = prompt.question.toLowerCase();
  const isCrossover = cat.includes("crossover") || q.includes("played for both");

  // IPL questions belong to Top 10 / IPL tier
  if (cat.startsWith("ipl") || q.includes(" in the ipl") || q.includes("an ipl")) {
    return { scope: "top10_ipl", isCrossover };
  }

  // Check if the prompt names a Top 11-20 team first (e.g., "against Ireland", "represented Nepal")
  if (TOP_11_TO_20_TEAMS.some((team) => q.includes(team))) {
    return { scope: "top20", isCrossover };
  }

  // Check if the prompt names one of the Top 10 international teams
  if (TOP_10_TEAMS.some((team) => q.includes(team))) {
    return { scope: "top10_ipl", isCrossover };
  }

  // Global format milestones without a country name (e.g., "Player of the Match in a Men's ODI")
  if (
    q.includes("player of the match in a men's") ||
    q.includes("5-wicket haul in a men's odi") ||
    q.includes("4-wicket haul in a men's t20i")
  ) {
    return { scope: "top10_ipl", isCrossover };
  }

  // Remaining prompts are Associate nations (#21+) or World/Regional XIs
  return { scope: "other", isCrossover };
}

function getBaseHardness(prompt: PromptPublic, idx: number, total: number): number {
  return typeof prompt.difficultyScore === "number"
    ? prompt.difficultyScore
    : idx / Math.max(1, total - 1);
}

function filterByDifficulty(pool: PromptPublic[], difficulty: DifficultyLevel): PromptPublic[] {
  const enriched = pool.map((p, idx) => {
    const { scope, isCrossover } = classifyPromptScope(p);
    return {
      prompt: p,
      score: getBaseHardness(p, idx, pool.length),
      scope,
      isCrossover,
    };
  });

  // Level 4 (Legendary): Unchanged — hardest 32% of the entire pool
  if (difficulty === "legendary") {
    const allSorted = [...enriched].sort((a, b) => a.score - b.score);
    const slice = allSorted.slice(Math.floor(allSorted.length * 0.68));
    return slice.length >= 6 ? slice.map((s) => s.prompt) : pool;
  }

  // Levels 1 & 2: Strictly Top 10 International Teams + standard IPL (no crossovers or associates)
  if (difficulty === "gully" || difficulty === "state") {
    const top10AndIpl = enriched
      .filter((item) => item.scope === "top10_ipl" && !item.isCrossover)
      .sort((a, b) => a.score - b.score);

    if (top10AndIpl.length >= 12) {
      const slice =
        difficulty === "gully"
          ? top10AndIpl.slice(0, Math.ceil(top10AndIpl.length * 0.55))
          : top10AndIpl.slice(Math.floor(top10AndIpl.length * 0.35));

      if (slice.length >= 6) {
        return slice.map((s) => s.prompt);
      }
    }
  }

  // Level 3 (International): Top 20 International Teams + IPL Crossovers + tougher Top 10 records
  const top20Pool = enriched
    .filter((item) => {
      if (item.scope === "top20") return true;
      if (item.scope === "top10_ipl") {
        // Include IPL crossovers and the harder upper 60% of Top 10 / IPL prompts
        return item.isCrossover || item.score >= 0.35;
      }
      return false;
    })
    .sort((a, b) => a.score - b.score);

  return top20Pool.length >= 6 ? top20Pool.map((s) => s.prompt) : pool;
}

function dealDiverseOver(pool: PromptPublic[], excludeSet: Set<string>): PromptPublic[] {
  const unseen = shuffle(pool.filter((q) => !excludeSet.has(q.id)));
  const seen = shuffle(pool.filter((q) => excludeSet.has(q.id)));
  const candidates = [...unseen, ...seen];

  const picked: PromptPublic[] = [];
  const usedCategories = new Set<string>();
  const usedIds = new Set<string>();

  for (const item of candidates) {
    if (picked.length === 6) break;
    if (!usedCategories.has(item.category)) {
      picked.push(item);
      usedCategories.add(item.category);
      usedIds.add(item.id);
    }
  }

  for (const item of candidates) {
    if (picked.length === 6) break;
    if (!usedIds.has(item.id)) {
      picked.push(item);
      usedIds.add(item.id);
    }
  }

  return shuffle(picked).map(({ id, category, question }) => ({
    id,
    category,
    question,
  }));
}

function normalizeDifficulty(raw?: string): DifficultyLevel {
  if (raw === "gully" || raw === "state" || raw === "international" || raw === "legendary") {
    return raw;
  }
  return "state";
}

async function handleOverRequest(
  env: Env,
  excludeIds: string[],
  difficulty: DifficultyLevel
): Promise<Response> {
  if (!cachedPool) {
    cachedPool = await env.CRILLION_KV.get<PromptPublic[]>("pool:prompts", "json");
  }
  if (!cachedPool || cachedPool.length < 6) {
    return Response.json({ error: "Question pool has fewer than 6 prompts." }, { status: 500 });
  }

  const band = filterByDifficulty(cachedPool, difficulty);
  const prompts = dealDiverseOver(band, new Set(excludeIds));

  return Response.json(
    {
      playDate: new Date().toISOString().slice(0, 10),
      difficulty,
      prompts,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = (await request.json().catch(() => ({}))) as {
    excludeIds?: string[];
    difficulty?: string;
  };
  return handleOverRequest(
    env,
    Array.isArray(body.excludeIds) ? body.excludeIds : [],
    normalizeDifficulty(body.difficulty)
  );
};

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const exclude = (url.searchParams.get("exclude") ?? "").split(",").filter(Boolean);
  const difficulty = normalizeDifficulty(url.searchParams.get("difficulty") ?? undefined);
  return handleOverRequest(env, exclude, difficulty);
};