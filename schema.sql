CREATE TABLE IF NOT EXISTS game_sessions (
  id TEXT PRIMARY KEY,
  play_date TEXT NOT NULL,
  total_score INTEGER NOT NULL,
  ball_scores_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_date_score
  ON game_sessions (play_date, total_score);