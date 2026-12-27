# Crillion — Reverse-Trivia Cricket Game

Play live: https://crillion.pages.dev

Crillion is a fast-paced cricket reverse-trivia game where **rarer valid answers score bigger runs** (1, 2, 3, 4, 6, or a 10-run "One in a Crillion" moonshot).

## Features
- **4 Difficulty Levels:** Gully Player & State Player (Top 10 International teams + IPL), International Player (Top 20 + IPL crossovers), and Legendary Player (hardest specialist pool).
- **6 Pixel-Art Stadiums:** Custom SVG arenas for SCG, Lord's, MCG, Eden Gardens, Newlands, and Wankhede with venue-specific skylines and floodlight layouts.
- **Run-Specific Animations:** Sprinting singles/doubles, boundary rope flashes, flaming sixer trails, umpire signals, and moonshot cutaways.
- **Automated Data Pipeline:** Generates and scores trivia prompts from Cricsheet ball-by-ball archives, Wikidata mappings, and Wikipedia 12-month pageviews.
- **Shareable Score Postcards:** Canvas-generated PNG match cards ready for social sharing.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4
- **Backend & Storage:** Cloudflare Pages Functions, Workers KV, D1 SQLite
- **Data Pipeline:** Node.js (Cricsheet + Wikidata + Wikimedia Pageviews API)

## Local Development
```bash
npm install
npm run build
npx wrangler pages dev ./dist