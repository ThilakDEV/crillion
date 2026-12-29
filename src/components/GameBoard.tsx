import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  JERSEYS,
  RARITY_GUIDE,
  STADIUMS,
  type JerseyKit,
  type StadiumTheme,
} from "../data/themes";
import {
  cgGameplayStart,
  cgGameplayStop,
  cgHappyTime,
  cgRequestMidgameAd,
  getPortalMuted,
  initCrazyGames,
  isCrazyGamesBuild,
  subscribePortalMute,
} from "../lib/crazygames";
import { generateScorePostcard, type GeneratedPostcard } from "../lib/postcard";
import { playSound, setAudioSuspended } from "../lib/sound";
import { showY8Interstitial } from "../lib/y8";
import {
  DIFFICULTIES,
  type BallResult,
  type DifficultyLevel,
  type OverResponse,
  type PromptItem,
  type RunTier,
  type ValidateResponse,
} from "../types";
import { CricketFieldSvg, type AnimCutaway } from "./CricketFieldSvg";

type Phase =
  | "START"
  | "PREPARING"
  | "BOWLING"
  | "PLAYING"
  | "MINIMIZING"
  | "ANIMATING"
  | "REVEAL"
  | "SUMMARY";

const IS_Y8 = import.meta.env.VITE_PLATFORM === "y8";
const TIME_PRESETS = [15, 25, 40, 60];
const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function GameBoard() {
  // Persisted Game Settings (Default: Level 2 State Player, 25s shot clock)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(() => {
    const saved = localStorage.getItem("crillion_difficulty");
    if (
      saved === "gully" ||
      saved === "state" ||
      saved === "international" ||
      saved === "legendary"
    ) {
      return saved;
    }
    return "state";
  });

  const [ballSeconds, setBallSeconds] = useState<number>(() => {
    const saved = Number(localStorage.getItem("crillion_time_limit"));
    return Number.isFinite(saved) && saved >= 10 && saved <= 120 ? saved : 25;
  });

  const [phase, setPhase] = useState<Phase>("START");
  const [overNumber, setOverNumber] = useState(1);
  const [playDate, setPlayDate] = useState("");
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [ballIdx, setBallIdx] = useState(0);
  const [guess, setGuess] = useState("");
  const [timeLeft, setTimeLeft] = useState(ballSeconds);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wrongMessage, setWrongMessage] = useState<string | null>(null);
  const [inputShake, setInputShake] = useState(false);

  const [results, setResults] = useState<BallResult[]>([]);
  const [percentile, setPercentile] = useState<number | null>(null);

  const [stadium, setStadium] = useState<StadiumTheme>(STADIUMS[0]);
  const [stadiumLocked, setStadiumLocked] = useState(false);
  const [jersey, setJersey] = useState<JerseyKit>(JERSEYS[0]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [portalMuted, setPortalMuted] = useState(false);
  const [adPaused, setAdPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const completedOversRef = useRef(0);

  const [svgClass, setSvgClass] = useState("");
  const [stageClass, setStageClass] = useState("");
  const [ballClass, setBallClass] = useState("");
  const [activeRun, setActiveRun] = useState<RunTier | null>(null);
  const [cutaway, setCutaway] = useState<AnimCutaway>("NONE");
  const [minimizedLabel, setMinimizedLabel] = useState("");

  const [showRarity, setShowRarity] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showStadiumModal, setShowStadiumModal] = useState(false);
  const [showJerseyModal, setShowJerseyModal] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);

  const [postcard, setPostcard] = useState<GeneratedPostcard | null>(null);
  const [postcardStatus, setPostcardStatus] = useState<string | null>(null);

  const [modalIdx, setModalIdx] = useState(0);
  const [loadingOver, setLoadingOver] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const animTokenRef = useRef(0);
  const prevGameplayActiveRef = useRef(false);

  const isPaused = adPaused || focusPaused;
  const effectiveSound = soundEnabled && !portalMuted && !isPaused;
  const isStrictPortal = isCrazyGamesBuild() || IS_Y8;

  // Suspend Web Audio immediately when muted, paused for an ad, or tab loses focus
  useEffect(() => {
    setAudioSuspended(!effectiveSound);
  }, [effectiveSound]);

  // Y8 QA requirement: pause timer & mute on tab switch/blur + block page scroll keys
  useEffect(() => {
    const handleHide = () => setFocusPaused(true);
    const handleShow = () => {
      if (!document.hidden) setFocusPaused(false);
    };
    const handleVisibility = () => (document.hidden ? handleHide() : handleShow());

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) {
        return;
      }
      if (["Space", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(e.code)) {
        e.preventDefault();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleHide);
    window.addEventListener("focus", handleShow);
    window.addEventListener("keydown", handleKeyDown, { passive: false });

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleHide);
      window.removeEventListener("focus", handleShow);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const currentDiffMeta =
    DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];

  const totalRuns = results.reduce((sum, r) => sum + r.runs, 0);
  const totalWickets = results.filter((r) => r.runs === 0).length;
  const overDecimal = results.length === 6 ? "OV 1.0" : `OV 0.${results.length}`;
  const currentPrompt = prompts[ballIdx];

  // Initialize CrazyGames SDK v3 and sync portal mute state
  useEffect(() => {
    void initCrazyGames().then((ready) => {
      if (!ready) return;
      setPortalMuted(getPortalMuted());
      subscribePortalMute((muted) => setPortalMuted(muted));
    });
  }, []);

  // Automatically balance CrazyGames gameplayStart / gameplayStop events
  const isGameplayActive =
    (phase === "BOWLING" ||
      phase === "PLAYING" ||
      phase === "MINIMIZING" ||
      phase === "ANIMATING" ||
      phase === "REVEAL") &&
    !isPaused &&
    !showSettingsModal &&
    !showStadiumModal &&
    !showJerseyModal &&
    !showRarity &&
    !postcard;

  useEffect(() => {
    if (isGameplayActive && !prevGameplayActiveRef.current) {
      cgGameplayStart();
    } else if (!isGameplayActive && prevGameplayActiveRef.current) {
      cgGameplayStop();
    }
    prevGameplayActiveRef.current = isGameplayActive;
  }, [isGameplayActive]);

  function updateDifficulty(next: DifficultyLevel) {
    setDifficulty(next);
    localStorage.setItem("crillion_difficulty", next);
  }

  function updateTimeLimit(nextSec: number) {
    const clamped = Math.min(120, Math.max(10, Math.round(nextSec) || 25));
    setBallSeconds(clamped);
    localStorage.setItem("crillion_time_limit", String(clamped));
    if (phase === "START") {
      setTimeLeft(clamped);
    }
  }

  function pickRandomStadium(currentId: string): StadiumTheme {
    const others = STADIUMS.filter((s) => s.id !== currentId);
    const pool = others.length > 0 ? others : STADIUMS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function resetAnimations() {
    animTokenRef.current += 1;
    setSvgClass("");
    setStageClass("");
    setBallClass("");
    setActiveRun(null);
    setCutaway("NONE");
    setMinimizedLabel("");
    setWrongMessage(null);
    setInputShake(false);
  }

  const triggerDelivery = useCallback(
    (index: number) => {
      setBallIdx(index);
      setGuess("");
      setTimeLeft(ballSeconds);
      resetAnimations();
      setPhase("BOWLING");

      const token = animTokenRef.current;
      playSound("bowl", effectiveSound);
      setSvgClass("bowling-delivery");
      setBallClass("ball-pitch-delivery");

      window.setTimeout(() => {
        if (animTokenRef.current !== token) return;
        setSvgClass("");
        setBallClass("");
        setPhase("PLAYING");
        window.setTimeout(() => inputRef.current?.focus(), 20);
      }, 560);
    },
    [ballSeconds, effectiveSound]
  );

  async function fetchOver(activeDiff: DifficultyLevel): Promise<OverResponse> {
    const storageKey = `crillion_seen_${activeDiff}`;
    const storedRaw = localStorage.getItem(storageKey);
    const seenIds: string[] = storedRaw ? (JSON.parse(storedRaw) as string[]) : [];

    const res = await fetch(`${API_BASE}/api/over`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ excludeIds: seenIds, difficulty: activeDiff }),
    });
    if (!res.ok) {
      throw new Error(`Failed to deal Over (${res.status})`);
    }

    const data = (await res.json()) as OverResponse;
    const nextSeen = [...seenIds, ...data.prompts.map((p) => p.id)].slice(-240);
    localStorage.setItem(storageKey, JSON.stringify(nextSeen));
    return data;
  }

  async function handleStartMatch() {
    setLoadingOver(true);
    setShowRarity(false);
    setShowSettingsModal(false);
    setShowStadiumModal(false);
    setShowJerseyModal(false);
    setPostcard(null);
    setResults([]);
    setPercentile(null);
    setModalIdx(0);

    if (!stadiumLocked) {
      setStadium((prev) => pickRandomStadium(prev.id));
    }

    try {
      const data = await fetchOver(difficulty);
      setOverNumber(1);
      setPlayDate(data.playDate);
      setPrompts(data.prompts);
      triggerDelivery(0);
    } finally {
      setLoadingOver(false);
    }
  }

  async function startNextOverAfterAd() {
    setPostcard(null);
    setResults([]);
    setPercentile(null);
    setModalIdx(0);
    setShowAnalysis(false);
    resetAnimations();

    if (!stadiumLocked) {
      setStadium((prev) => pickRandomStadium(prev.id));
    }

    playSound("tryAgain", soundEnabled && !portalMuted && !focusPaused);
    setPhase("PREPARING");
    setStageClass("try-again-flash");
    setSvgClass("try-again-reset");

    try {
      const [data] = await Promise.all([fetchOver(difficulty), wait(560)]);
      setOverNumber((n) => n + 1);
      setPlayDate(data.playDate);
      setPrompts(data.prompts);
      triggerDelivery(0);
    } finally {
      setLoadingOver(false);
    }
  }

  function handleTryAgain() {
    if (loadingOver) return;
    setLoadingOver(true);
    completedOversRef.current += 1;

    if (IS_Y8) {
      void (async () => {
        if (completedOversRef.current % 2 === 0) {
          await showY8Interstitial(
            "over-complete",
            () => setAdPaused(true),
            () => setAdPaused(false)
          );
        }
        await startNextOverAfterAd();
      })();
      return;
    }

    cgRequestMidgameAd({
      onPause: () => setAdPaused(true),
      onResume: () => {
        setAdPaused(false);
        void startNextOverAfterAd();
      },
    });
  }

  function handleGoHome() {
    playSound("home", effectiveSound);
    resetAnimations();
    setPostcard(null);
    setOverNumber(1);
    setBallIdx(0);
    setResults([]);
    setPercentile(null);
    setModalIdx(0);
    setShowAnalysis(false);
    setIsSubmitting(false);
    setPhase("START");
  }

  // Shot Clock: pauses during ads; keeps running during retries until valid hit, LEAVE, or 0s
  useEffect(() => {
    if (phase !== "PLAYING" || isPaused) return;
    if (timeLeft <= 0) {
      void finalizeDotOrTimeout(true);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [phase, timeLeft, isPaused]);

  async function playRunChoreography(runs: RunTier, token: number) {
    setActiveRun(runs);
    setCutaway("NONE");

    if (runs === 0) {
      setSvgClass("stumps-broken");
      setBallClass("ball-fly-0");
      playSound("wicket", effectiveSound);
      await wait(700);
      return;
    }

    if (runs === 1) {
      setSvgClass("swing-follow-through batsman-run-1");
      setBallClass("ball-fly-1");
      playSound("hit", effectiveSound);
      await wait(1380);
      return;
    }

    if (runs === 2) {
      setSvgClass("swing-follow-through batsman-run-2");
      setBallClass("ball-fly-2");
      playSound("hit", effectiveSound);
      await wait(1980);
      return;
    }

    if (runs === 3) {
      setSvgClass("swing-follow-through");
      setBallClass("ball-fly-3");
      playSound("hit", effectiveSound);
      await wait(680);
      if (animTokenRef.current !== token) return;
      setCutaway("ZOOM_BALL_3");
      await wait(1150);
      return;
    }

    if (runs === 4) {
      setSvgClass("swing-follow-through");
      setBallClass("ball-fly-4");
      playSound("boundary", effectiveSound);
      await wait(940);
      if (animTokenRef.current !== token) return;
      setCutaway("ZOOM_UMPIRE_4");
      await wait(1280);
      return;
    }

    if (runs === 6) {
      setSvgClass("swing-follow-through");
      setBallClass("ball-fly-6");
      playSound("sixer", effectiveSound);
      await wait(1120);
      if (animTokenRef.current !== token) return;
      setCutaway("ZOOM_UMPIRE_6");
      await wait(1300);
      return;
    }

    // 10 Runs: Fire-trail ball rockets past the stands straight to the Moon
    setSvgClass("swing-follow-through");
    setBallClass("ball-fly-10");
    playSound("sixer", effectiveSound);
    await wait(1320);
    if (animTokenRef.current !== token) return;
    setCutaway("ZOOM_MOON_10");
    await wait(1450);
  }

  async function finalizeDotOrTimeout(isTimeout: boolean) {
    if (!currentPrompt || phase !== "PLAYING") return;
    setIsSubmitting(true);
    inputRef.current?.blur();

    const res = await fetch(`${API_BASE}/api/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promptId: currentPrompt.id, guess: "" }),
    });
    const data = (await res.json()) as ValidateResponse;

    const ballResult: BallResult = {
      question: currentPrompt.question,
      gem: data.gem,
      answerLabel: isTimeout ? "Timed out" : "Left ball",
      tierName: data.tierName,
      runs: 0,
      dist: data.dist,
      desc: data.desc,
    };

    const token = ++animTokenRef.current;
    setPhase("MINIMIZING");
    await wait(180);
    if (animTokenRef.current !== token) return;

    setMinimizedLabel(`PICK: ${ballResult.answerLabel}`);
    setPhase("ANIMATING");
    await playRunChoreography(0, token);
    if (animTokenRef.current !== token) return;

    setCutaway("NONE");
    setResults((prev) => [...prev, ballResult]);
    setIsSubmitting(false);
    setPhase("REVEAL");
  }

  async function submitGuess(rawInput: string) {
    const trimmed = rawInput.trim();
    if (!trimmed || !currentPrompt || isSubmitting || phase !== "PLAYING") return;
    setIsSubmitting(true);

    const res = await fetch(`${API_BASE}/api/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        promptId: currentPrompt.id,
        guess: trimmed,
      }),
    });
    const data = (await res.json()) as ValidateResponse;

    // WRONG ANSWER: Keep shot clock running so player can retry until time expires
    if (!data.valid) {
      setIsSubmitting(false);
      setGuess("");
      setWrongMessage(`"${trimmed}" IS NOT ON THE CARD — TRY AGAIN!`);
      setInputShake(false);
      window.requestAnimationFrame(() => setInputShake(true));
      playSound("wicket", effectiveSound);
      window.setTimeout(() => inputRef.current?.focus(), 20);
      return;
    }

    if (data.runs === 10) {
      cgHappyTime();
    }

    // VALID ANSWER: Blur input, play custom run choreography, then show Reveal scorecard
    inputRef.current?.blur();
    const answerLabel = data.matchedName ?? trimmed;
    const ballResult: BallResult = {
      question: currentPrompt.question,
      gem: data.gem,
      answerLabel,
      tierName: data.tierName,
      runs: data.runs,
      dist: data.dist,
      desc: data.desc,
    };

    const token = ++animTokenRef.current;
    setWrongMessage(null);
    setPhase("MINIMIZING");
    await wait(180);
    if (animTokenRef.current !== token) return;

    setMinimizedLabel(`PICK: ${answerLabel}`);
    setPhase("ANIMATING");
    await playRunChoreography(data.runs, token);
    if (animTokenRef.current !== token) return;

    setCutaway("NONE");
    setResults((prev) => [...prev, ballResult]);
    setIsSubmitting(false);
    setPhase("REVEAL");
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!guess.trim()) return;
    void submitGuess(guess);
  }

  const handleNextBall = useCallback(async () => {
    if (phase !== "REVEAL") return;

    if (ballIdx < 5) {
      triggerDelivery(ballIdx + 1);
      return;
    }

    setModalIdx(0);
    setShowAnalysis(false);
    setPhase("SUMMARY");

    if (totalRuns >= 32) {
      cgHappyTime();
    }

    try {
      const res = await fetch(`${API_BASE}/api/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playDate,
          totalScore: totalRuns,
          ballScores: results.map((r) => r.runs),
        }),
      });
      const scoreData = (await res.json()) as { percentile?: number };
      if (typeof scoreData.percentile === "number") {
        setPercentile(scoreData.percentile);
      }
    } catch {
      // Non-blocking D1 save
    }
  }, [ballIdx, phase, playDate, results, totalRuns, triggerDelivery]);

  // Press ENTER during REVEAL to jump straight to Next Ball / Final Score
  useEffect(() => {
    if (phase !== "REVEAL") return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Enter" || e.repeat) return;
      if (
        showSettingsModal ||
        showStadiumModal ||
        showJerseyModal ||
        showRarity ||
        Boolean(postcard)
      ) {
        return;
      }
      e.preventDefault();
      void handleNextBall();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleNextBall,
    phase,
    postcard,
    showJerseyModal,
    showRarity,
    showSettingsModal,
    showStadiumModal,
  ]);

  function getRankTitle(runs: number): string {
    if (runs >= 45) return "ONE IN A CRILLION!";
    if (runs >= 32) return "POWER HITTER!";
    if (runs >= 20) return "CLEAN STRIKER";
    if (runs >= 10) return "STEADY ANCHOR";
    return "TAILENDER";
  }

  async function handleOpenSharePostcard() {
    const siteUrl = window.location.origin;
    const card = await generateScorePostcard({
      overNumber,
      totalRuns,
      totalWickets,
      rankTitle: getRankTitle(totalRuns),
      stadiumName: stadium.name,
      difficulty: currentDiffMeta,
      results,
      siteUrl,
    });
    setPostcardStatus(null);
    setPostcard(card);
  }

  async function handleShareOrCopyPostcard() {
    if (!postcard) return;
    const file = new File([postcard.blob], `crillion-over-${overNumber}.png`, {
      type: "image/png",
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Crillion — Cricket Trivia",
          text: postcard.shareMessage,
        });
        setPostcardStatus("POSTCARD SHARED!");
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      if (navigator.clipboard && "ClipboardItem" in window) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": postcard.blob }),
        ]);
        setPostcardStatus("POSTCARD IMAGE COPIED! PASTE ANYWHERE TO CHALLENGE FRIENDS.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(postcard.shareMessage);
        setPostcardStatus("CHALLENGE MESSAGE & LINK COPIED!");
      }
    } catch {
      await navigator.clipboard?.writeText(postcard.shareMessage);
      setPostcardStatus("CHALLENGE MESSAGE & LINK COPIED!");
    }
  }

  function handleDownloadPostcard() {
    if (!postcard) return;
    const a = document.createElement("a");
    a.href = postcard.dataUrl;
    a.download = `crillion-over-${overNumber}.png`;
    a.click();
    setPostcardStatus("POSTCARD SAVED AS PNG!");
  }

  const isLowTime = timeLeft <= Math.min(7, Math.floor(ballSeconds * 0.3));
  const latestResult = results[results.length - 1];
  const activeModalBall = results[modalIdx];

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col relative">
      {/* Top-Left Rarity Star Button (Start screen only) */}
      {phase === "START" && (
        <button
          type="button"
          onClick={() => {
            setShowSettingsModal(false);
            setShowStadiumModal(false);
            setShowJerseyModal(false);
            setShowRarity(true);
          }}
          aria-label="View Rarity and Run Tiers"
          className="fixed top-gutter-md left-gutter-md z-40 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-abyss-surface/95 border-2 border-cyan-glow text-cyan-glow font-pixel text-mono-sm uppercase cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors"
        >
          <span
            className="material-symbols-outlined text-mono-lg"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            star
          </span>
          <span>RARITY</span>
        </button>
      )}

      {/* Minimal Top-Left Match Pill while Question Dialog is hidden (Bowling / Animating / Reveal) */}
      {phase !== "START" && phase !== "PLAYING" && phase !== "MINIMIZING" && (
        <div className="fixed top-gutter-md left-gutter-md z-30 flex items-center gap-gutter-md bg-abyss-surface/95 border border-cyan-glow px-gutter-md py-gutter-xs cyan-box-glow">
          <div className="flex flex-col">
            <span className="font-pixel text-mono-sm text-cyan-glow tabular-nums">
              SCORE {totalRuns}/{totalWickets} · {overDecimal}
            </span>
            <span className="font-mono text-[10px] text-cyan-soft uppercase">
              BALL {ballIdx + 1}/6 · LVL {currentDiffMeta.level}: {currentDiffMeta.label}
            </span>
          </div>
        </div>
      )}

      {/* Top-Right Control Dock: Sound, Settings, Stadium & Jersey */}
      <div className="fixed top-gutter-md right-gutter-md z-40 flex items-center gap-gutter-xs">
        <button
          type="button"
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next && !portalMuted && !isPaused) playSound("hit", true);
          }}
          aria-label="Toggle sound effects"
          title="Toggle sound effects"
          className={`w-10 h-10 bg-abyss-surface/95 border-2 border-cyan-glow flex items-center justify-center cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors ${
            effectiveSound ? "text-cyan-glow" : "text-ink-muted"
          }`}
        >
          <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
            {effectiveSound ? "volume_up" : "volume_off"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowStadiumModal(false);
            setShowJerseyModal(false);
            setShowRarity(false);
            setShowSettingsModal(true);
          }}
          aria-label="Game Settings (Difficulty & Timer)"
          title="Difficulty & Timer Settings"
          className="w-10 h-10 bg-abyss-surface/95 border-2 border-cyan-glow text-cyan-glow flex items-center justify-center cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors"
        >
          <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
            settings
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowSettingsModal(false);
            setShowJerseyModal(false);
            setShowRarity(false);
            setShowStadiumModal(true);
          }}
          aria-label="Select stadium"
          title="Select stadium"
          className="w-10 h-10 bg-abyss-surface/95 border-2 border-cyan-glow text-cyan-glow flex items-center justify-center cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors"
        >
          <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
            stadium
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowSettingsModal(false);
            setShowStadiumModal(false);
            setShowRarity(false);
            setShowJerseyModal(true);
          }}
          aria-label="Select jersey color"
          title="Select jersey color"
          className="relative w-10 h-10 bg-abyss-surface/95 border-2 border-cyan-glow text-cyan-glow flex items-center justify-center cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors"
        >
          <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
            checkroom
          </span>
          <span
            className="absolute -bottom-1 -right-1 w-3 h-3 border border-abyss-bg"
            style={{ backgroundColor: jersey.jersey }}
          />
        </button>
      </div>

      {/* Full-Screen Stadium Arena */}
      <main className="flex-1 w-full h-full relative overflow-hidden">
        <div
          id="stadium-stage"
          className={`relative w-full h-full overflow-hidden bg-abyss-bg ${stageClass}`}
        >
          <div className="relative w-full h-full flex items-center justify-center select-none bg-abyss-bg">
            <CricketFieldSvg
              stadium={stadium}
              jersey={jersey}
              svgClass={svgClass}
              ballClass={ballClass}
              activeRun={activeRun}
              cutaway={cutaway}
            />

            {/* Start Screen Overlay */}
            {phase === "START" && (
              <div className="absolute inset-0 z-30 bg-abyss-bg/90 flex flex-col items-center justify-center p-gutter-lg text-center gap-gutter-md">
                <div className="flex flex-col items-center gap-gutter-xs">
                  <h1 className="font-pixel text-pixel-lg text-krill-pink krillion-logo-shadow">
                    CRILLION
                  </h1>
                  <p className="font-pixel text-pixel-sm text-cyan-glow uppercase tracking-widest">
                    THE RANDOM OVER
                  </p>
                  <p className="font-mono text-mono-sm text-ink-primary mt-gutter-xs">
                    1 over · 6 balls · {ballSeconds}s each · rarer answers hit longer sixes
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSettingsModal(true)}
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs bg-abyss-card border border-cyan-glow text-cyan-soft font-mono text-mono-sm uppercase hover:border-ink-primary transition-colors"
                >
                  <span className="text-cyan-glow font-pixel text-[11px]">
                    LEVEL {currentDiffMeta.level}: {currentDiffMeta.label}
                  </span>
                  <span className="text-abyss-border">|</span>
                  <span>{ballSeconds}S CLOCK</span>
                  <span className="material-symbols-outlined text-mono-md text-cyan-glow" aria-hidden="true">
                    tune
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loadingOver}
                  onClick={() => void handleStartMatch()}
                  className="mt-gutter-xs inline-flex items-center justify-center px-gutter-xl py-gutter-md min-h-[56px] bg-abyss-surface border-2 border-cyan-glow text-ink-primary font-pixel text-pixel-sm uppercase cyan-box-glow hover:bg-cyan-glow hover:text-abyss-bg transition-colors disabled:opacity-50"
                >
                  <span>{loadingOver ? "LOADING PITCH..." : "▼ START THE MATCH ▼"}</span>
                </button>
              </div>
            )}

            {/* Preparing New Over Banner */}
            {phase === "PREPARING" && (
              <div className="absolute inset-0 z-[25] bg-abyss-bg/65 flex items-center justify-center pointer-events-none">
                <div className="px-gutter-xl py-gutter-md bg-abyss-surface border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase cyan-box-glow">
                  ↻ PREPARING NEW OVER...
                </div>
              </div>
            )}

            {/* Bowling Delivery Banner */}
            {phase === "BOWLING" && (
              <div className="absolute bottom-gutter-xl inset-x-gutter-md z-20 flex justify-center pointer-events-none">
                <div className="px-gutter-lg py-gutter-xs bg-abyss-surface/95 border border-cyan-glow text-cyan-glow font-pixel text-mono-sm uppercase">
                  BOWLER RUNNING IN...
                </div>
              </div>
            )}

            {/* Centered Question Dialog WITH Large Attached Scoreboard */}
            {(phase === "PLAYING" || phase === "MINIMIZING") && currentPrompt && (
              <div className="absolute inset-0 z-20 flex items-center justify-center p-gutter-md pointer-events-none">
                <article
                  className={`pointer-events-auto w-full max-w-2xl bg-abyss-surface/95 border-2 border-cyan-glow cyan-box-glow flex flex-col transition-all duration-200 ${
                    phase === "MINIMIZING" ? "opacity-0 scale-75" : "opacity-100 scale-100"
                  }`}
                >
                  {/* ATTACHED LARGE SCOREBOARD */}
                  <div className="bg-abyss-card border-b-2 border-cyan-glow px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                      {/* Match Score & Over */}
                      <div className="flex items-baseline gap-gutter-md">
                        <div className="flex flex-col">
                          <span className="font-mono text-[11px] text-cyan-soft uppercase tracking-wider">
                            MATCH SCORE
                          </span>
                          <div className="flex items-baseline gap-gutter-sm">
                            <span className="font-pixel text-[28px] leading-none text-cyan-glow tabular-nums">
                              {totalRuns}/{totalWickets}
                            </span>
                            <span className="font-mono text-mono-md text-ink-muted tabular-nums">
                              {overDecimal}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Large Shot Clock */}
                      <div className="flex flex-col items-end gap-gutter-xs min-w-[140px]">
                        <div className="inline-flex items-center gap-gutter-xs">
                          <span
                            className={`material-symbols-outlined text-mono-lg ${
                              isLowTime ? "text-krill-pink" : "text-cyan-glow"
                            }`}
                            aria-hidden="true"
                          >
                            timer
                          </span>
                          <span
                            className={`font-pixel text-pixel-md tabular-nums leading-none ${
                              isLowTime ? "text-krill-pink" : "text-ink-primary"
                            }`}
                          >
                            {timeLeft}s
                          </span>
                        </div>
                        <div className="w-32 sm:w-40 h-3 bg-abyss-bg border border-abyss-border overflow-hidden">
                          <div
                            className={`h-full origin-left transition-transform duration-300 ${
                              isLowTime ? "bg-krill-pink" : "bg-cyan-glow"
                            }`}
                            style={{ transform: `scaleX(${Math.max(0, timeLeft / ballSeconds)})` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 6-Ball Over Progress + Difficulty & Stadium Row */}
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-abyss-border/70">
                      <div className="flex items-center gap-gutter-xs" aria-label="Over progress">
                        {Array.from({ length: 6 }, (_, i) => {
                          const res = results[i];
                          let style = "bg-abyss-bg text-ink-muted border-abyss-border";
                          let label = String(i + 1);
                          if (res) {
                            if (res.runs === 0) {
                              style = "bg-krill-pink-dark text-ink-primary border-krill-pink";
                              label = "W";
                            } else if (res.runs >= 6) {
                              style = "bg-cyan-glow text-abyss-bg border-cyan-glow";
                              label = String(res.runs);
                            } else {
                              style = "bg-turf-pixel text-ink-primary border-turf-pixel-light";
                              label = String(res.runs);
                            }
                          } else if (i === ballIdx) {
                            style = "bg-abyss-surface text-cyan-glow border-2 border-cyan-glow";
                          }
                          return (
                            <span
                              key={i}
                              className={`inline-flex items-center justify-center w-7 h-7 font-pixel text-mono-sm tabular-nums border ${style}`}
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>

                      <span className="font-mono text-[11px] text-cyan-soft uppercase tracking-wider">
                        LVL {currentDiffMeta.level}: {currentDiffMeta.label} · {stadium.name}
                      </span>
                    </div>
                  </div>

                  {/* QUESTION ASKING BODY */}
                  <div className="p-gutter-lg flex flex-col gap-gutter-md">
                    <header className="flex items-center justify-between gap-gutter-sm border-b border-abyss-border pb-gutter-xs">
                      <span className="font-pixel text-mono-sm text-cyan-glow uppercase">
                        BALL {ballIdx + 1} OF 6 · {currentPrompt.category}
                      </span>
                      <span className="font-mono text-mono-sm text-ink-muted uppercase">
                        {ballSeconds}S CLOCK
                      </span>
                    </header>

                    <h2 className="font-mono text-mono-lg text-ink-primary font-bold">
                      {currentPrompt.question}
                    </h2>

                    {wrongMessage && (
                      <div
                        role="alert"
                        className="px-gutter-md py-gutter-xs bg-krill-pink-dark/90 border border-krill-pink text-ink-primary font-pixel text-[11px] uppercase"
                      >
                        ✗ {wrongMessage}
                      </div>
                    )}

                    <form
                      onSubmit={handleFormSubmit}
                      className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm ${
                        inputShake ? "animate-input-shake" : ""
                      }`}
                    >
                      <div className="relative flex-1 flex items-center">
                        <span
                          className="material-symbols-outlined absolute left-gutter-md text-cyan-glow pointer-events-none"
                          aria-hidden="true"
                        >
                          sports_cricket
                        </span>
                        <input
                          ref={inputRef}
                          type="text"
                          autoComplete="off"
                          value={guess}
                          onChange={(e) => setGuess(e.target.value)}
                          disabled={phase !== "PLAYING" || isSubmitting}
                          placeholder="TYPE YOUR CRICKET PICK..."
                          aria-label="Your cricket trivia answer"
                          className="w-full min-h-[48px] pl-11 pr-gutter-md bg-abyss-bg text-ink-primary placeholder:text-ink-muted border border-abyss-border focus:border-cyan-glow focus:ring-1 focus:ring-cyan-glow font-mono text-mono-md disabled:opacity-60"
                        />
                      </div>

                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="submit"
                          disabled={phase !== "PLAYING" || isSubmitting}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] bg-abyss-card border-2 border-cyan-glow text-ink-primary font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg transition-colors cyan-box-glow disabled:opacity-50"
                        >
                          <span>{isSubmitting ? "CHECKING..." : "▼ HIT SHOT ▼"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={phase !== "PLAYING" || isSubmitting}
                          onClick={() => void finalizeDotOrTimeout(false)}
                          className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[48px] bg-abyss-bg text-ink-muted border border-abyss-border font-mono text-mono-sm uppercase hover:border-krill-pink hover:text-krill-pink transition-colors disabled:opacity-50"
                        >
                          <span>LEAVE</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </article>
              </div>
            )}

            {/* Minimized Pick Pill while Shot Animation Plays */}
            {phase === "ANIMATING" && cutaway === "NONE" && (
              <div className="absolute bottom-gutter-xl inset-x-gutter-md z-20 flex justify-center pointer-events-none">
                <div className="px-gutter-md py-gutter-xs bg-abyss-surface/90 border border-abyss-border text-ink-muted font-mono text-mono-sm truncate max-w-md">
                  <span>{minimizedLabel}</span>
                </div>
              </div>
            )}

            {/* Shot Score Card Reveal (Press ENTER still advances to Next Ball) */}
            {phase === "REVEAL" && latestResult && (
              <div className="absolute inset-x-gutter-md top-1/2 -translate-y-1/2 z-30 flex justify-center pointer-events-none">
                <div
                  className={`pointer-events-auto cutaway-zoom-in w-full bg-abyss-surface/95 border-2 border-cyan-glow cyan-box-glow flex flex-col items-center text-center gap-gutter-sm ${
                    latestResult.runs === 1 ? "max-w-xs p-gutter-md" : "max-w-md p-gutter-lg"
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`inline-flex items-center justify-center min-w-[56px] h-14 px-gutter-md border-2 font-pixel text-pixel-lg tabular-nums ${
                        latestResult.runs === 0
                          ? "bg-krill-pink-dark border-krill-pink text-ink-primary"
                          : latestResult.runs >= 6
                          ? "bg-cyan-glow border-ink-primary text-abyss-bg"
                          : "bg-abyss-card border-cyan-glow text-cyan-glow"
                      }`}
                    >
                      {latestResult.runs === 0 ? "W" : latestResult.runs}
                    </span>

                    <div className="flex flex-col items-start text-left">
                      <span className="px-gutter-sm py-gutter-xs bg-krill-pink text-ink-primary font-pixel text-mono-sm uppercase">
                        {latestResult.tierName}
                      </span>
                      <span className="font-mono text-mono-sm text-cyan-soft mt-gutter-xs">
                        {latestResult.runs === 1 ? "+1 RUN" : `+${latestResult.runs} RUNS`}
                      </span>
                    </div>
                  </div>

                  <p className="font-mono text-mono-lg text-ink-primary font-bold">
                    {latestResult.answerLabel}
                  </p>
                  <p className="font-mono text-mono-sm text-ink-muted">
                    {latestResult.desc} · {latestResult.dist}
                  </p>

                  <button
                    type="button"
                    onClick={() => void handleNextBall()}
                    className="mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg transition-colors"
                  >
                    <span>
                      {ballIdx < 5 ? "▼ NEXT BALL ▼" : "▼ FINAL SCORE ▼"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Final Score Modal */}
      {phase === "SUMMARY" && activeModalBall && (
        <div className="fixed inset-0 z-50 bg-abyss-bg/85 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-lg bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-md border-b border-abyss-border pb-gutter-md">
              <div>
                <span className="font-mono text-mono-sm text-cyan-soft uppercase">
                  OVER #{overNumber} COMPLETE · LVL {currentDiffMeta.level} ({currentDiffMeta.label})
                  {percentile !== null ? ` · TOP ${Math.max(1, 100 - percentile)}%` : ""}
                </span>
                <h2 className="font-pixel text-pixel-md text-krill-pink uppercase">
                  {getRankTitle(totalRuns)}
                </h2>
                <p className="font-mono text-mono-sm text-ink-muted mt-gutter-xs">
                  GROUND: {stadium.name}
                </p>
              </div>
              <div className="px-gutter-md py-gutter-sm bg-abyss-card border border-cyan-glow text-center shrink-0">
                <div className="font-pixel text-pixel-md text-cyan-glow tabular-nums">
                  {totalRuns}/{totalWickets}
                </div>
                <div className="font-mono text-mono-sm text-ink-muted">OF 60 RUNS</div>
              </div>
            </header>

            <button
              type="button"
              onClick={() => setShowAnalysis((s) => !s)}
              className="w-full inline-flex items-center justify-between px-gutter-md py-gutter-sm bg-abyss-card border border-abyss-border text-cyan-soft font-mono text-mono-sm uppercase hover:border-cyan-glow"
            >
              <span>
                {showAnalysis ? "HIDE BALL-BY-BALL ANALYSIS" : "VIEW BALL-BY-BALL ANALYSIS"}
              </span>
              <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                {showAnalysis ? "expand_less" : "expand_more"}
              </span>
            </button>

            {showAnalysis && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="bg-abyss-card border border-abyss-border p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-ink-muted uppercase">
                      BALL {modalIdx + 1} · {activeModalBall.tierName}
                    </span>
                    <span className="font-pixel text-mono-sm text-cyan-glow tabular-nums">
                      {activeModalBall.runs === 1 ? "1 RUN" : `${activeModalBall.runs} RUNS`}
                    </span>
                  </div>
                  <p className="font-mono text-mono-sm text-ink-muted">
                    {activeModalBall.question}
                  </p>
                  <p className="font-mono text-mono-md text-ink-primary">
                    {activeModalBall.answerLabel}
                  </p>
                  <p className="font-mono text-mono-sm text-cyan-soft">
                    10-RUN GEM: {activeModalBall.gem}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm">
                  <button
                    type="button"
                    disabled={modalIdx === 0}
                    onClick={() => setModalIdx((i) => Math.max(0, i - 1))}
                    className="px-gutter-md py-gutter-xs bg-abyss-card border border-abyss-border text-ink-primary font-mono text-mono-sm hover:border-cyan-glow disabled:opacity-40"
                  >
                    ◀ PREV BALL
                  </button>
                  <span className="font-mono text-mono-sm text-cyan-soft tabular-nums">
                    {modalIdx + 1} / {results.length}
                  </span>
                  <button
                    type="button"
                    disabled={modalIdx >= results.length - 1}
                    onClick={() => setModalIdx((i) => Math.min(results.length - 1, i + 1))}
                    className="px-gutter-md py-gutter-xs bg-abyss-card border border-abyss-border text-ink-primary font-mono text-mono-sm hover:border-cyan-glow disabled:opacity-40"
                  >
                    NEXT BALL ▶
                  </button>
                </div>
              </div>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-abyss-border">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm min-h-[44px] bg-abyss-card border border-abyss-border text-ink-primary font-mono text-mono-sm uppercase hover:border-cyan-glow"
                >
                  <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
                    home
                  </span>
                  <span>HOME</span>
                </button>

                {!isStrictPortal && (
                  <button
                    type="button"
                    onClick={() => void handleOpenSharePostcard()}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm min-h-[44px] bg-abyss-card border border-abyss-border text-ink-primary font-mono text-mono-sm uppercase hover:border-cyan-glow"
                  >
                    <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
                      share
                    </span>
                    <span>SHARE</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowSettingsModal(true)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm min-h-[44px] bg-abyss-card border border-abyss-border text-cyan-soft font-mono text-mono-sm uppercase hover:border-cyan-glow"
                >
                  <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
                    tune
                  </span>
                  <span>DIFFICULTY</span>
                </button>
              </div>

              <button
                type="button"
                disabled={loadingOver}
                onClick={handleTryAgain}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg disabled:opacity-50"
              >
                <span>{loadingOver ? "DEALING..." : "↻ TRY AGAIN"}</span>
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Share Score Postcard Modal */}
      {postcard && (
        <div className="fixed inset-0 z-[60] bg-abyss-bg/90 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-xl bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-abyss-border pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-mono-lg text-cyan-glow" aria-hidden="true">
                  photo_camera
                </span>
                <h2 className="font-pixel text-pixel-sm text-cyan-glow uppercase">
                  SHARE SCORE POSTCARD
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPostcard(null)}
                aria-label="Close postcard"
                className="w-8 h-8 bg-abyss-card border border-abyss-border text-ink-primary flex items-center justify-center hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="border border-abyss-border bg-abyss-bg overflow-hidden">
              <img
                src={postcard.dataUrl}
                alt="Crillion Score Postcard"
                className="w-full h-auto block"
              />
            </div>

            <pre className="p-gutter-sm bg-abyss-card border border-abyss-border font-mono text-mono-sm text-ink-primary whitespace-pre-wrap">
              {postcard.shareMessage}
            </pre>

            {postcardStatus && (
              <p className="font-pixel text-[11px] text-cyan-glow uppercase text-center">
                ✓ {postcardStatus}
              </p>
            )}

            <footer className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-abyss-border">
              <button
                type="button"
                onClick={handleDownloadPostcard}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[44px] bg-abyss-card border border-abyss-border text-ink-primary font-mono text-mono-sm uppercase hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
                  download
                </span>
                <span>SAVE PNG</span>
              </button>

              <button
                type="button"
                onClick={() => void handleShareOrCopyPostcard()}
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg"
              >
                <span className="material-symbols-outlined text-mono-lg" aria-hidden="true">
                  share
                </span>
                <span>SHARE / COPY CARD</span>
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Game Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-[60] bg-abyss-bg/85 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-lg bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md max-h-[92vh] overflow-y-auto">
            <header className="flex items-center justify-between border-b border-abyss-border pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-mono-lg text-cyan-glow" aria-hidden="true">
                  settings
                </span>
                <h2 className="font-pixel text-pixel-sm text-cyan-glow uppercase">
                  MATCH SETTINGS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                aria-label="Close settings"
                className="w-8 h-8 bg-abyss-card border border-abyss-border text-ink-primary flex items-center justify-center hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-pixel text-[11px] text-cyan-soft uppercase">
                SELECT DIFFICULTY (DEFAULT: LEVEL 2)
              </span>
              <div className="grid grid-cols-1 gap-gutter-xs">
                {DIFFICULTIES.map((item) => {
                  const active = item.id === difficulty;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        updateDifficulty(item.id);
                        playSound("hit", effectiveSound);
                      }}
                      className={`flex items-center justify-between gap-gutter-sm p-gutter-sm text-left bg-abyss-card border ${
                        active
                          ? "border-2 border-cyan-glow cyan-box-glow"
                          : "border-abyss-border hover:border-cyan-soft"
                      }`}
                    >
                      <div className="flex flex-col">
                        <span
                          className={`font-pixel text-mono-sm ${
                            active ? "text-cyan-glow" : "text-ink-primary"
                          }`}
                        >
                          LEVEL {item.level}: {item.label.toUpperCase()}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">{item.desc}</span>
                      </div>
                      <span className="px-gutter-sm py-gutter-xs bg-abyss-bg border border-abyss-border font-mono text-[10px] text-cyan-soft shrink-0">
                        {item.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-abyss-border">
              <span className="font-pixel text-[11px] text-cyan-soft uppercase">
                SHOT CLOCK TIME LIMIT (PER BALL)
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {TIME_PRESETS.map((sec) => {
                  const active = ballSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        updateTimeLimit(sec);
                        playSound("hit", effectiveSound);
                      }}
                      className={`px-gutter-md py-gutter-xs font-pixel text-mono-sm bg-abyss-card border ${
                        active
                          ? "border-2 border-cyan-glow text-cyan-glow cyan-box-glow"
                          : "border-abyss-border text-ink-primary hover:border-cyan-soft"
                      }`}
                    >
                      {sec}S
                    </button>
                  );
                })}

                <label className="inline-flex items-center gap-gutter-xs ml-auto font-mono text-mono-sm text-ink-muted">
                  <span>CUSTOM:</span>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={ballSeconds}
                    onChange={(e) => updateTimeLimit(Number(e.target.value))}
                    className="w-20 px-gutter-sm py-gutter-xs bg-abyss-bg border border-abyss-border text-ink-primary font-mono text-mono-sm focus:border-cyan-glow"
                  />
                  <span>S</span>
                </label>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-gutter-xs border-t border-abyss-border">
              <span className="font-mono text-[11px] text-ink-muted">
                {phase === "SUMMARY"
                  ? "Click Try Again on scorecard to play with new settings"
                  : "Applies to your next Over"}
              </span>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg"
              >
                SAVE & CLOSE
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Rarity = Distance Modal */}
      {showRarity && (
        <div className="fixed inset-0 z-50 bg-abyss-bg/85 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-md bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-abyss-border pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-mono-lg text-cyan-glow"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  star
                </span>
                <h2 className="font-pixel text-pixel-sm text-cyan-glow uppercase">
                  RARITY = DISTANCE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRarity(false)}
                aria-label="Close rarity guide"
                className="w-8 h-8 bg-abyss-card border border-abyss-border text-ink-primary flex items-center justify-center hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <ul className="flex flex-col gap-gutter-xs">
              {RARITY_GUIDE.map((item) => (
                <li
                  key={item.name}
                  className={`flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-xs bg-abyss-card border ${item.border}`}
                >
                  <div className="flex flex-col">
                    <span className={`font-pixel text-mono-sm uppercase ${item.accent}`}>
                      {item.name}
                    </span>
                    <span className="font-mono text-mono-sm text-ink-muted">{item.desc}</span>
                  </div>
                  <span className={`font-pixel text-mono-sm tabular-nums shrink-0 ${item.runsColor}`}>
                    {item.runs}
                  </span>
                </li>
              ))}
            </ul>

            <footer className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowRarity(false)}
                className="px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg"
              >
                GOT IT
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Stadium Selector Modal */}
      {showStadiumModal && (
        <div className="fixed inset-0 z-50 bg-abyss-bg/85 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-lg bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-abyss-border pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-mono-lg text-cyan-glow" aria-hidden="true">
                  stadium
                </span>
                <h2 className="font-pixel text-pixel-sm text-cyan-glow uppercase">
                  SELECT STADIUM
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowStadiumModal(false)}
                aria-label="Close stadium selector"
                className="w-8 h-8 bg-abyss-card border border-abyss-border text-ink-primary flex items-center justify-center hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {STADIUMS.map((s) => {
                const active = s.id === stadium.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStadiumLocked(true);
                      setStadium(s);
                      playSound("hit", effectiveSound);
                    }}
                    className={`flex items-center gap-gutter-sm p-gutter-sm text-left bg-abyss-card border ${
                      active
                        ? "border-2 border-cyan-glow cyan-box-glow"
                        : "border-abyss-border hover:border-cyan-soft"
                    }`}
                  >
                    <div className="w-9 h-9 shrink-0 border border-abyss-border flex flex-col overflow-hidden">
                      <span className="h-4 w-full" style={{ background: s.sky }} />
                      <span className="h-1 w-full" style={{ background: s.trim }} />
                      <span className="h-4 w-full" style={{ background: s.turfBase }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`font-pixel text-[11px] truncate ${
                          active ? "text-cyan-glow" : "text-ink-primary"
                        }`}
                      >
                        {s.name}
                      </div>
                      <div className="font-mono text-[10px] text-ink-muted truncate">{s.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-abyss-border">
              <button
                type="button"
                onClick={() => {
                  setStadiumLocked(false);
                  setStadium((prev) => pickRandomStadium(prev.id));
                  playSound("tryAgain", effectiveSound);
                }}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[44px] bg-abyss-card border border-abyss-border text-cyan-soft font-mono text-mono-sm uppercase hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  shuffle
                </span>
                <span>RANDOM</span>
              </button>
              <button
                type="button"
                onClick={() => setShowStadiumModal(false)}
                className="px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg"
              >
                DONE
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Jersey Kit Selector Modal */}
      {showJerseyModal && (
        <div className="fixed inset-0 z-50 bg-abyss-bg/85 flex items-center justify-center p-gutter-md">
          <article className="w-full max-w-lg bg-abyss-surface border-2 border-cyan-glow p-gutter-lg cyan-box-glow flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-abyss-border pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-mono-lg text-cyan-glow" aria-hidden="true">
                  checkroom
                </span>
                <h2 className="font-pixel text-pixel-sm text-cyan-glow uppercase">JERSEY KIT</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowJerseyModal(false)}
                aria-label="Close jersey selector"
                className="w-8 h-8 bg-abyss-card border border-abyss-border text-ink-primary flex items-center justify-center hover:border-cyan-glow"
              >
                <span className="material-symbols-outlined text-mono-md" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              {JERSEYS.map((j) => {
                const active = j.id === jersey.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => {
                      setJersey(j);
                      playSound("hit", effectiveSound);
                    }}
                    className={`flex flex-col items-center gap-gutter-xs p-gutter-sm bg-abyss-card border ${
                      active
                        ? "border-2 border-cyan-glow cyan-box-glow"
                        : "border-abyss-border hover:border-cyan-soft"
                    }`}
                  >
                    <div
                      className="w-8 h-8 border-2 flex items-center justify-center"
                      style={{ background: j.jersey, borderColor: j.trim }}
                    >
                      <span className="w-3 h-1" style={{ background: j.sleeve }} />
                    </div>
                    <span
                      className={`font-pixel text-[10px] text-center ${
                        active ? "text-cyan-glow" : "text-ink-primary"
                      }`}
                    >
                      {j.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <footer className="flex justify-end pt-gutter-xs border-t border-abyss-border">
              <button
                type="button"
                onClick={() => setShowJerseyModal(false)}
                className="px-gutter-lg py-gutter-sm min-h-[44px] bg-abyss-card border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase hover:bg-cyan-glow hover:text-abyss-bg"
              >
                DONE
              </button>
            </footer>
          </article>
        </div>
      )}
    </div>
  );
}