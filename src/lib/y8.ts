declare global {
  interface Window {
    y8?: {
      sdk: () => Y8SdkInstance;
      emitReadyEvent?: () => void;
    };
  }
}

export interface Y8User {
  nickname?: string;
  [key: string]: unknown;
}

interface Y8SdkInstance {
  init: (
    appConfig: { appId: string; autoLogin?: boolean },
    adConfig?: {
      gameId: string;
      preloadAdBreaks?: "on" | "auto";
      sound?: "on" | "off";
      onReady?: () => void;
    }
  ) => void;
  onAuth: (cb: (user: Y8User | null, error?: Error) => void) => void;
  login: () => void;
  logout: () => void;
  getUser: () => Y8User | null;
  showAd: (opts: {
    type?: "start" | "pause" | "next" | "browse" | "reward";
    name?: string;
    beforeAd?: () => void;
    afterAd?: () => void;
    beforeReward?: (showAdFn: () => void) => void;
    adDismissed?: () => void;
    adViewed?: () => void;
    adBreakDone?: (info: { breakStatus?: string }) => void;
  }) => Promise<unknown>;
  saveLeaderboardScore: (opts: {
    table: string;
    points: number;
    allowDuplicates?: boolean;
    highest?: boolean;
    playerName?: string | null;
  }) => Promise<unknown>;
}

const IS_Y8 = import.meta.env.VITE_PLATFORM === "y8";
const Y8_APP_ID = import.meta.env.VITE_Y8_APP_ID ?? "6b334733851b5ce5deef8e8d";
const Y8_GAME_ID = import.meta.env.VITE_Y8_GAME_ID ?? "315709";

let y8Sdk: Y8SdkInstance | null = null;
let currentUser: Y8User | null = null;
let initialized = false;
const authListeners = new Set<(user: Y8User | null) => void>();

function initSdkNow() {
  if (initialized || !window.y8 || !Y8_APP_ID) return;
  initialized = true;
  try {
    y8Sdk = window.y8.sdk();
    const appConfig = { appId: Y8_APP_ID, autoLogin: true };
    const adConfig = Y8_GAME_ID
      ? {
          gameId: Y8_GAME_ID,
          preloadAdBreaks: "on" as const,
          sound: "on" as const,
          onReady: () => {},
        }
      : undefined;

    y8Sdk.init(appConfig, adConfig);
    y8Sdk.onAuth((user, error) => {
      if (error) {
        console.warn("Y8 auth notice:", error.message);
        return;
      }
      currentUser = user;
      authListeners.forEach((fn) => fn(user));
    });
  } catch (err) {
    console.warn("Y8 SDK init failed (ad blocker or offline):", err);
  }
}

export function initY8(): void {
  if (!IS_Y8) return;
  window.addEventListener("y8sdk.ready", initSdkNow, { once: true });
  if (window.y8) {
    initSdkNow();
  }
}

export function onY8AuthChange(cb: (user: Y8User | null) => void): () => void {
  authListeners.add(cb);
  cb(currentUser);
  return () => {
    authListeners.delete(cb);
  };
}

/** MUST be called synchronously inside a direct button click handler (no await before it). */
export function triggerY8Login(): void {
  if (!IS_Y8 || !y8Sdk) return;
  y8Sdk.login();
}

export function getY8User(): Y8User | null {
  return currentUser;
}

/** Shows an interstitial between Overs. Never freezes if blocked or skipped. */
export async function showY8Interstitial(
  name: string,
  onPause: () => void,
  onResume: () => void
): Promise<void> {
  if (!IS_Y8 || !y8Sdk) return;
  try {
    await y8Sdk.showAd({
      type: "next",
      name,
      beforeAd: onPause,
      afterAd: onResume,
      adBreakDone: () => {},
    });
  } catch {
    onResume();
  }
}

/** Submits a score if the player is logged in to Y8. */
export async function submitY8Score(table: string, points: number): Promise<boolean> {
  if (!IS_Y8 || !y8Sdk || !currentUser) return false;
  try {
    await y8Sdk.saveLeaderboardScore({
      table,
      points,
      allowDuplicates: false,
      highest: true,
      playerName: null,
    });
    return true;
  } catch {
    return false;
  }
}