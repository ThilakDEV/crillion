type AdType = "midgame" | "rewarded";

interface CrazyGamesSDKv3 {
  environment: "crazygames" | "local" | "disabled";
  init: () => Promise<void>;
  game: {
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime: () => void;
    loadingStart: () => void;
    loadingStop: () => void;
    settings: {
      muteAudio: boolean;
    };
    addSettingsChangeListener: (
      listener: (settings: { muteAudio: boolean }) => void
    ) => void;
  };
  ad: {
    requestAd: (
      type: AdType,
      callbacks: {
        adStarted?: () => void;
        adFinished?: () => void;
        adError?: (error: unknown) => void;
      }
    ) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazyGamesSDKv3 };
  }
}

let initialized = false;
let sdkAvailable = false;

export async function initCrazyGames(): Promise<boolean> {
  if (initialized) return sdkAvailable;
  initialized = true;

  const sdk = window.CrazyGames?.SDK;
  if (!sdk || sdk.environment === "disabled") {
    sdkAvailable = false;
    return false;
  }

  try {
    await sdk.init();
    sdkAvailable = true;
  } catch {
    sdkAvailable = false;
  }
  return sdkAvailable;
}

export function isCrazyGamesBuild(): boolean {
  return (
    import.meta.env.VITE_PLATFORM === "crazygames" ||
    window.CrazyGames?.SDK?.environment === "crazygames" ||
    window.CrazyGames?.SDK?.environment === "local"
  );
}

export function getPortalMuted(): boolean {
  if (!sdkAvailable) return false;
  return Boolean(window.CrazyGames?.SDK?.game?.settings?.muteAudio);
}

export function subscribePortalMute(cb: (muted: boolean) => void): void {
  if (!sdkAvailable) return;
  try {
    window.CrazyGames?.SDK?.game?.addSettingsChangeListener((settings) => {
      cb(Boolean(settings?.muteAudio));
    });
  } catch {
    // Ignore outside CrazyGames
  }
}

export function cgGameplayStart(): void {
  if (!sdkAvailable) return;
  try {
    window.CrazyGames?.SDK?.game?.gameplayStart();
  } catch {}
}

export function cgGameplayStop(): void {
  if (!sdkAvailable) return;
  try {
    window.CrazyGames?.SDK?.game?.gameplayStop();
  } catch {}
}

export function cgHappyTime(): void {
  if (!sdkAvailable) return;
  try {
    window.CrazyGames?.SDK?.game?.happytime();
  } catch {}
}

export function cgRequestMidgameAd(handlers: {
  onPause: () => void;
  onResume: () => void;
}): void {
  const adsEnabled = import.meta.env.VITE_ENABLE_CG_ADS === "true";
  const sdk = window.CrazyGames?.SDK;

  if (!adsEnabled || !sdkAvailable || !sdk?.ad?.requestAd) {
    handlers.onResume();
    return;
  }

  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    handlers.onResume();
  };

  try {
    sdk.ad.requestAd("midgame", {
      adStarted: () => handlers.onPause(),
      adFinished: done,
      adError: done,
    });
  } catch {
    done();
  }
}