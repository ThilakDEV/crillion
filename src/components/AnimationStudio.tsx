import { useEffect, useState } from "react";
import { JERSEYS, STADIUMS } from "../data/themes";
import { type RunTier } from "../types";
import { CricketFieldSvg, type AnimCutaway } from "./CricketFieldSvg";

interface AnimPreset {
  id: string;
  label: string;
  activeRun: RunTier;
  svgClass: string;
  ballClass: string;
  cutaway: AnimCutaway;
  defaultFreezeMs: number;
}

const PRESETS: AnimPreset[] = [
  {
    id: "0-wicket",
    label: "0 · Wicket",
    activeRun: 0,
    svgClass: "stumps-broken",
    ballClass: "ball-fly-0",
    cutaway: "NONE",
    defaultFreezeMs: 420,
  },
  {
    id: "1-run",
    label: "1 · Single",
    activeRun: 1,
    svgClass: "swing-follow-through batsman-run-1",
    ballClass: "ball-fly-1",
    cutaway: "NONE",
    defaultFreezeMs: 650,
  },
  {
    id: "2-runs",
    label: "2 · Double",
    activeRun: 2,
    svgClass: "swing-follow-through batsman-run-2",
    ballClass: "ball-fly-2",
    cutaway: "NONE",
    defaultFreezeMs: 900,
  },
  {
    id: "3-shot",
    label: "3 · Shot",
    activeRun: 3,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-3",
    cutaway: "NONE",
    defaultFreezeMs: 450,
  },
  {
    id: "3-zoom",
    label: "3 · Ball Zoom",
    activeRun: 3,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-3",
    cutaway: "ZOOM_BALL_3",
    defaultFreezeMs: 650,
  },
  {
    id: "4-shot",
    label: "4 · Boundary",
    activeRun: 4,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-4",
    cutaway: "NONE",
    defaultFreezeMs: 550,
  },
  {
    id: "4-umpire",
    label: "4 · Umpire",
    activeRun: 4,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-4",
    cutaway: "ZOOM_UMPIRE_4",
    defaultFreezeMs: 650,
  },
  {
    id: "6-shot",
    label: "6 · Sixer",
    activeRun: 6,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-6",
    cutaway: "NONE",
    defaultFreezeMs: 650,
  },
  {
    id: "6-umpire",
    label: "6 · Umpire",
    activeRun: 6,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-6",
    cutaway: "ZOOM_UMPIRE_6",
    defaultFreezeMs: 650,
  },
  {
    id: "10-shot",
    label: "10 · Moonshot",
    activeRun: 10,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-10",
    cutaway: "NONE",
    defaultFreezeMs: 750,
  },
  {
    id: "10-moon",
    label: "10 · Moon Zoom",
    activeRun: 10,
    svgClass: "swing-follow-through",
    ballClass: "ball-fly-10",
    cutaway: "ZOOM_MOON_10",
    defaultFreezeMs: 750,
  },
];

export function AnimationStudio() {
  const params = new URLSearchParams(window.location.search);
  const initialPreset =
    PRESETS.find((p) => p.id === params.get("preset")) ?? PRESETS[0];

  const [preset, setPreset] = useState<AnimPreset>(initialPreset);
  const [stadiumIdx, setStadiumIdx] = useState(() => {
    const q = params.get("stadium");
    if (!q) return 0;
    const idx = STADIUMS.findIndex((s) => s.id === q);
    return idx >= 0 ? idx : 0;
  });
  const [jerseyIdx, setJerseyIdx] = useState(() => {
    const q = params.get("jersey");
    if (!q) return 0;
    const idx = JERSEYS.findIndex((j) => j.id === q);
    return idx >= 0 ? idx : 0;
  });
  const [freezeMs, setFreezeMs] = useState<number>(() => {
    const q = Number(params.get("freeze"));
    return Number.isFinite(q) && q > 0 ? q : initialPreset.defaultFreezeMs;
  });
  const [autoFreeze, setAutoFreeze] = useState(true);
  const [paused, setPaused] = useState(true);
  const [hideControls, setHideControls] = useState(params.get("hide") === "1");
  const [replayKey, setReplayKey] = useState(0);

  // Scrub CSS animations deterministically to the exact peak frame
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const animations = document.getAnimations();
        if (autoFreeze) {
          animations.forEach((anim) => {
            anim.pause();
            anim.currentTime = freezeMs;
          });
          setPaused(true);
        } else if (paused) {
          animations.forEach((anim) => anim.pause());
        } else {
          animations.forEach((anim) => anim.play());
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [preset, freezeMs, autoFreeze, paused, replayKey]);

  // Keyboard shortcuts: H = hide/show bar, Space = pause/resume, R = live replay
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "h" || e.key === "H") {
        setHideControls((v) => !v);
      } else if (e.key === "r" || e.key === "R") {
        setAutoFreeze(false);
        setPaused(false);
        setReplayKey((k) => k + 1);
      } else if (e.key === " ") {
        e.preventDefault();
        if (paused) {
          setAutoFreeze(false);
          setPaused(false);
        } else {
          setPaused(true);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paused]);

  function selectPreset(next: AnimPreset) {
    setPreset(next);
    setFreezeMs(next.defaultFreezeMs);
    setAutoFreeze(true);
    setReplayKey((k) => k + 1);
  }

  function handleReplay() {
    setAutoFreeze(false);
    setPaused(false);
    setReplayKey((k) => k + 1);
  }

  function handleTogglePause() {
    if (paused) {
      setAutoFreeze(false);
      setPaused(false);
    } else {
      setPaused(true);
    }
  }

  return (
    <div className="h-screen w-screen overflow-hidden relative bg-abyss-bg select-none">
      {/* Full-Screen Clean Arena */}
      <div
        key={replayKey}
        className="w-full h-full flex items-center justify-center"
      >
        <CricketFieldSvg
          stadium={STADIUMS[stadiumIdx]}
          jersey={JERSEYS[jerseyIdx]}
          svgClass={preset.svgClass}
          ballClass={preset.ballClass}
          activeRun={preset.activeRun}
          cutaway={preset.cutaway}
        />
      </div>

      {/* Collapsible Dev Control Bar (Press H to hide completely before screenshotting) */}
      {!hideControls && (
        <div className="fixed bottom-3 inset-x-3 z-50 bg-abyss-surface/95 border-2 border-cyan-glow p-3 flex flex-col gap-2 font-mono text-xs text-ink-primary">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPreset(item)}
                className={`px-2.5 py-1 border uppercase ${
                  preset.id === item.id
                    ? "bg-cyan-glow text-abyss-bg border-cyan-glow font-bold"
                    : "bg-abyss-card border-abyss-border hover:border-cyan-glow"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-abyss-border">
            <label className="flex items-center gap-1.5">
              <span>STADIUM:</span>
              <select
                value={stadiumIdx}
                onChange={(e) => setStadiumIdx(Number(e.target.value))}
                className="bg-abyss-bg border border-abyss-border px-2 py-1"
              >
                {STADIUMS.map((s, i) => (
                  <option key={s.id} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5">
              <span>JERSEY:</span>
              <select
                value={jerseyIdx}
                onChange={(e) => setJerseyIdx(Number(e.target.value))}
                className="bg-abyss-bg border border-abyss-border px-2 py-1"
              >
                {JERSEYS.map((j, i) => (
                  <option key={j.id} value={i}>
                    {j.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={autoFreeze}
                onChange={(e) => setAutoFreeze(e.target.checked)}
              />
              <span>FREEZE AT {freezeMs}ms</span>
              <input
                type="range"
                min={50}
                max={1500}
                step={25}
                value={freezeMs}
                onChange={(e) => {
                  setAutoFreeze(true);
                  setFreezeMs(Number(e.target.value));
                }}
                className="w-28"
              />
            </label>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={handleReplay}
                className="px-2.5 py-1 bg-abyss-card border border-cyan-glow text-cyan-glow"
              >
                REPLAY (R)
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                className="px-2.5 py-1 bg-abyss-card border border-abyss-border"
              >
                {paused ? "RESUME (SPACE)" : "PAUSE (SPACE)"}
              </button>
              <button
                type="button"
                onClick={() => setHideControls(true)}
                className="px-2.5 py-1 bg-krill-pink text-ink-primary font-bold"
              >
                HIDE BAR (H)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}