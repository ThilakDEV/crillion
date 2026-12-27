import type { BallResult, DifficultyMeta } from "../types";

export interface PostcardOptions {
  overNumber: number;
  totalRuns: number;
  totalWickets: number;
  rankTitle: string;
  stadiumName: string;
  difficulty: DifficultyMeta;
  results: BallResult[];
  siteUrl: string;
}

export interface GeneratedPostcard {
  dataUrl: string;
  blob: Blob;
  shareMessage: string;
}

export async function generateScorePostcard(opts: PostcardOptions): Promise<GeneratedPostcard> {
  const width = 900;
  const height = 520;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // 1. Dark Pavilion Background & Outer Willow Gold Border
  ctx.fillStyle = "#151916";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#E5C158";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Subtle CRT Scanlines
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let y = 20; y < height - 20; y += 4) {
    ctx.fillRect(18, y, width - 36, 1);
  }

  // 2. Top Header: CRILLION 3D Logo + Over & Difficulty Pill
  ctx.font = 'bold 42px "Silkscreen", monospace';
  ctx.fillStyle = "#E5C158";
  ctx.fillText("CRILLION", 47, 79);
  ctx.fillStyle = "#E05A4D";
  ctx.fillText("CRILLION", 44, 76);

  ctx.font = 'bold 15px "Space Mono", monospace';
  ctx.fillStyle = "#D2C59B";
  ctx.fillText(`OVER #${opts.overNumber} · ${opts.stadiumName}`, 46, 108);

  // Difficulty Badge (Top Right)
  const diffLabel = `LVL ${opts.difficulty.level}: ${opts.difficulty.label.toUpperCase()}`;
  ctx.font = 'bold 14px "Silkscreen", monospace';
  const badgeW = Math.max(230, ctx.measureText(diffLabel).width + 32);
  const badgeX = width - 44 - badgeW;
  ctx.fillStyle = "#262C27";
  ctx.fillRect(badgeX, 42, badgeW, 38);
  ctx.strokeStyle = "#E5C158";
  ctx.lineWidth = 2;
  ctx.strokeRect(badgeX, 42, badgeW, 38);
  ctx.fillStyle = "#E5C158";
  ctx.fillText(diffLabel, badgeX + 16, 66);

  // 3. Center Score Card Panel
  ctx.fillStyle = "#1D221E";
  ctx.fillRect(44, 132, width - 88, 152);
  ctx.strokeStyle = "#3D463F";
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 132, width - 88, 152);

  // Rank Title
  ctx.font = 'bold 28px "Silkscreen", monospace';
  ctx.fillStyle = "#E05A4D";
  ctx.fillText(opts.rankTitle, 68, 184);

  ctx.font = '15px "Space Mono", monospace';
  ctx.fillStyle = "#A8B0A7";
  ctx.fillText("6 BALLS · RARER CRICKET PICKS HIT LONGER SIXES", 68, 216);

  // Big Score Box on Right
  ctx.fillStyle = "#262C27";
  ctx.fillRect(width - 268, 150, 200, 116);
  ctx.strokeStyle = "#E5C158";
  ctx.lineWidth = 3;
  ctx.strokeRect(width - 268, 150, 200, 116);

  ctx.font = 'bold 40px "Silkscreen", monospace';
  ctx.fillStyle = "#E5C158";
  ctx.textAlign = "center";
  ctx.fillText(`${opts.totalRuns}/${opts.totalWickets}`, width - 168, 206);

  ctx.font = 'bold 14px "Space Mono", monospace';
  ctx.fillStyle = "#D2C59B";
  ctx.fillText("OF 60 RUNS", width - 168, 240);
  ctx.textAlign = "left";

  // 4. 6-Ball Breakdown Tiles
  const tileW = 126;
  const tileGap = 11;
  const startX = 44;
  const tileY = 306;

  opts.results.slice(0, 6).forEach((ball, idx) => {
    const x = startX + idx * (tileW + tileGap);
    let bg = "#245A36";
    let border = "#2E7245";
    let text = "#F4F1EA";
    let val = `${ball.runs}`;

    if (ball.runs === 0) {
      bg = "#7A241C";
      border = "#E05A4D";
      val = "W";
    } else if (ball.runs >= 6) {
      bg = "#E5C158";
      border = "#F4F1EA";
      text = "#151916";
    }

    ctx.fillStyle = bg;
    ctx.fillRect(x, tileY, tileW, 86);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, tileY, tileW, 86);

    ctx.textAlign = "center";
    ctx.font = 'bold 12px "Space Mono", monospace';
    ctx.fillStyle = ball.runs >= 6 ? "#151916" : "#D2C59B";
    ctx.fillText(`BALL ${idx + 1}`, x + tileW / 2, tileY + 24);

    ctx.font = 'bold 30px "Silkscreen", monospace';
    ctx.fillStyle = text;
    ctx.fillText(val, x + tileW / 2, tileY + 64);
    ctx.textAlign = "left";
  });

  // 5. Bottom Challenge CTA Banner + Website URL
  ctx.fillStyle = "#262C27";
  ctx.fillRect(44, 414, width - 88, 66);
  ctx.strokeStyle = "#E5C158";
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 414, width - 88, 66);

  ctx.font = 'bold 17px "Silkscreen", monospace';
  ctx.fillStyle = "#F4F1EA";
  ctx.fillText("TRY THE GAME — LET'S SEE YOUR SCORE!", 64, 444);

  ctx.font = 'bold 14px "Space Mono", monospace';
  ctx.fillStyle = "#E5C158";
  ctx.fillText(opts.siteUrl, 64, 467);

  const glyphs = opts.results
    .map((r) => {
      if (r.runs === 10) return "🚀";
      if (r.runs === 6) return "6️⃣";
      if (r.runs === 4) return "4️⃣";
      if (r.runs === 0) return "❌";
      return String(r.runs);
    })
    .join(" ");

  const shareMessage =
    `🏏 Crillion Over #${opts.overNumber} (${opts.difficulty.label} · ${opts.stadiumName})\n` +
    `${glyphs}\n` +
    `Score: ${opts.totalRuns}/${opts.totalWickets} (of 60) — ${opts.rankTitle}\n` +
    `Try the game — let's see your score! 👇\n${opts.siteUrl}`;

  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), "image/png")
  );
  const dataUrl = canvas.toDataURL("image/png");

  return { dataUrl, blob, shareMessage };
}