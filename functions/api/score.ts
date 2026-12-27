export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const { playDate, totalScore, ballScores } = (await request.json()) as {
    playDate: string;
    totalScore: number;
    ballScores: number[];
  };

  if (!playDate || !Array.isArray(ballScores) || ballScores.length !== 6) {
    return Response.json({ error: "Invalid score payload" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO game_sessions (id, play_date, total_score, ball_scores_json) VALUES (?, ?, ?, ?)"
  )
    .bind(id, playDate, totalScore, JSON.stringify(ballScores))
    .run();

  const stats = await env.DB.prepare(
    `SELECT
       COUNT(*) AS total_players,
       SUM(CASE WHEN total_score <= ? THEN 1 ELSE 0 END) AS beat_or_tied
     FROM game_sessions
     WHERE play_date = ?`
  )
    .bind(totalScore, playDate)
    .first<{ total_players: number; beat_or_tied: number }>();

  const percentile =
    stats && stats.total_players > 0
      ? Math.round((stats.beat_or_tied / stats.total_players) * 100)
      : 100;

  return Response.json({ id, percentile, totalPlayers: stats?.total_players ?? 1 });
};