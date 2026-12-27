export type RunTier = 0 | 1 | 2 | 3 | 4 | 6 | 10;

export interface PromptPublic {
  id: string;
  category: string;
  question: string;
  difficultyScore?: number;
  teamScope?: "top10_ipl" | "top20" | "other";
}

export interface AnswerEntry {
  canonicalName: string;
  aliases: string[];
  tier: Exclude<RunTier, 0>;
}

export interface PromptAnswerSheet {
  gem: string;
  answers: AnswerEntry[];
}

export type PoolAnswerSheet = Record<string, PromptAnswerSheet>;