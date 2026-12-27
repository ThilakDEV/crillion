import type { PromptAnswerSheet, RunTier } from "../lib/types";
import { buildPromptIndex, matchGuess, type IndexedPrompt } from "../lib/matching";

const TIER_META: Record<RunTier, { name: string; runs: RunTier; dist: string; desc: string }> = {
  0:  { name: "Bowled!",            runs: 0,  dist: "0m",    desc: "Missed the line or timed out" },
  1:  { name: "Single",             runs: 1,  dist: "32m",   desc: "Obvious or very common answer" },
  2:  { name: "It's a two",         runs: 2,  dist: "150m",  desc: "Predictable clever or joke answer" },
  3:  { name: "Three",              runs: 3,  dist: "68m",   desc: "Reasonable answer past obvious picks" },
  4:  { name: "Boundary",           runs: 4,  dist: "78m",   desc: "Uncommon but recognizable answer" },
  6:  { name: "Sixer",              runs: 6,  dist: "104m",  desc: "Niche or specialized cricket cut" },
  10: { name: "Out of the stadium", runs: 10, dist: "142m+", desc: "Top-scoring one-in-a-Crillion pick!" },
};

const promptCache = new Map<string, IndexedPrompt>();
const MAX_CACHE = 120;

async function getPromptIndex(env: Env, promptId: string): Promise<IndexedPrompt | null> {
  const cached = promptCache.get(promptId);
  if (cached) return cached;

  const sheet = await env.CRILLION_KV.get<PromptAnswerSheet>(`ans:${promptId}`, "json");
  if (!sheet) return null;

  const indexed = buildPromptIndex(sheet);
  if (promptCache.size >= MAX_CACHE) {
    const oldest = promptCache.keys().next().value;
    if (oldest) promptCache.delete(oldest);
  }
  promptCache.set(promptId, indexed);
  return indexed;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const { promptId = "", guess = "" } = (await request.json()) as {
    promptId?: string;
    guess?: string;
  };

  const promptIndex = await getPromptIndex(env, promptId);
  if (!promptIndex) {
    return Response.json({ error: "Unknown promptId" }, { status: 404 });
  }

  const matched = guess.trim() ? matchGuess(guess, promptIndex) : null;
  const tier: RunTier = matched ? matched.tier : 0;
  const meta = TIER_META[tier];

  return Response.json({
    valid: Boolean(matched),
    tier,
    tierName: meta.name,
    runs: meta.runs,
    dist: meta.dist,
    desc: meta.desc,
    matchedName: matched ? matched.canonicalName : null,
    gem: promptIndex.gem,
  });
};