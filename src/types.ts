export type RunTier = 0 | 1 | 2 | 3 | 4 | 6 | 10;

export type DifficultyLevel = "gully" | "state" | "international" | "legendary";

export interface DifficultyMeta {
  id: DifficultyLevel;
  level: number;
  label: string;
  tag: string;
  desc: string;
}

export const DIFFICULTIES: DifficultyMeta[] = [
  {
    id: "gully",
    level: 1,
    label: "Gully Player",
    tag: "EASY",
    desc: "Top 10 international teams & IPL — famous stars & broad squads",
  },
  {
    id: "state",
    level: 2,
    label: "State Player",
    tag: "MEDIUM · DEFAULT",
    desc: "Top 10 international teams & IPL — centuries, hauls & deeper picks",
  },
  {
    id: "international",
    level: 3,
    label: "International Player",
    tag: "HARD",
    desc: "Top 20 international teams & IPL crossovers — tougher records",
  },
  {
    id: "legendary",
    level: 4,
    label: "Legendary Player",
    tag: "EXPERT",
    desc: "All nations, rare franchise crossovers & narrowest specialist pools",
  },
];
export interface PromptItem {
  id: string;
  category: string;
  question: string;
}

export interface OverResponse {
  playDate: string;
  difficulty: DifficultyLevel;
  prompts: PromptItem[];
}

export interface ValidateResponse {
  valid: boolean;
  tier: RunTier;
  tierName: string;
  runs: RunTier;
  dist: string;
  desc: string;
  matchedName: string | null;
  gem: string;
}

export interface BallResult {
  question: string;
  gem: string;
  answerLabel: string;
  tierName: string;
  runs: RunTier;
  dist: string;
  desc: string;
}