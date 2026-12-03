"use client";

export type StudioSoundType =
  | "mcp-create"
  | "mcp-update"
  | "mcp-restore"
  | "mcp-delete"
  | "mcp-conflict"
  | "create"
  | "update"
  | "delete"
  | "error";

const SOUND_PREF_STORAGE_KEY = "studio:sound-enabled";
const SOUND_PREF_EVENT = "studio:sound-preference-changed";

interface ToneStep {
  freq: number;
  delay: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
  slideTo?: number;
}

const SOUND_PRESETS: Record<StudioSoundType, ToneStep[]> = {
  // Bright ascending fifth chime for new MCP component
  "mcp-create": [
    { freq: 523.25, delay: 0, duration: 0.11, gain: 0.065, type: "sine" }, // C5
    { freq: 783.99, delay: 0.075, duration: 0.16, gain: 0.07, type: "triangle" }, // G5
  ],
  // Crisp harmonic double-ping for MCP update / patch
  "mcp-update": [
    { freq: 587.33, delay: 0, duration: 0.08, gain: 0.055, type: "sine" }, // D5
    { freq: 880, delay: 0.06, duration: 0.13, gain: 0.06, type: "sine" }, // A5
  ],
  // Gentle 3-note ascending resolve for MCP version restore
  "mcp-restore": [
    { freq: 523.25, delay: 0, duration: 0.08, gain: 0.05, type: "sine" }, // C5
    { freq: 659.25, delay: 0.06, duration: 0.08, gain: 0.055, type: "sine" }, // E5
    { freq: 783.99, delay: 0.12, duration: 0.14, gain: 0.06, type: "sine" }, // G5
  ],
  // Soft descending pop for MCP delete
  "mcp-delete": [
    { freq: 392, delay: 0, duration: 0.08, gain: 0.055, type: "sine" }, // G4
    { freq: 261.63, delay: 0.065, duration: 0.12, gain: 0.05, type: "sine" }, // C4
  ],
  // Gentle attention chime for dirty conflict warning
  "mcp-conflict": [
    { freq: 440, delay: 0, duration: 0.09, gain: 0.06, type: "triangle" }, // A4
    { freq: 349.23, delay: 0.1, duration: 0.14, gain: 0.055, type: "triangle" }, // F4
  ],
  // Upward pop/chime for UI component creation
  create: [
    { freq: 493.88, delay: 0, duration: 0.08, gain: 0.055, type: "sine" }, // B4
    { freq: 739.99, delay: 0.06, duration: 0.13, gain: 0.06, type: "sine" }, // F#5
  ],
  // Subtle confirmation blip for UI save / update
  update: [
    { freq: 659.25, delay: 0, duration: 0.075, gain: 0.045, type: "sine" }, // E5
    { freq: 880, delay: 0.045, duration: 0.095, gain: 0.045, type: "sine" }, // A5
  ],
  // Soft downward pop for UI delete
  delete: [
    { freq: 329.63, delay: 0, duration: 0.07, gain: 0.05, type: "sine", slideTo: 220 },
  ],
  // Muted low double-pulse for errors
  error: [
    { freq: 220, delay: 0, duration: 0.09, gain: 0.06, type: "triangle" },
    { freq: 174.61, delay: 0.1, duration: 0.12, gain: 0.055, type: "triangle" },
  ],
};

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * Returns whether studio UI/MCP sound effects are enabled (defaults to true).
 */
export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage?.getItem(SOUND_PREF_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== "false";
  } catch {
    return true;
  }
}

/**
 * Persists the sound preference in localStorage and notifies subscribers.
 */
export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(SOUND_PREF_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors in restricted environments
  }
  if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
    window.dispatchEvent(
      new CustomEvent(SOUND_PREF_EVENT, { detail: { enabled } })
    );
  }
}

/**
 * Toggles sound effects on/off and returns the new enabled state.
 */
export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playStudioSound("update", { force: true });
  }
  return next;
}

/**
 * Subscribes to sound preference changes across tabs and components.
 */
export function subscribeSoundPreference(
  listener: (enabled: boolean) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const detail = (e as CustomEvent<{ enabled?: boolean }>).detail;
    listener(detail?.enabled ?? isSoundEnabled());
  };
  const handleStorage = (e: StorageEvent) => {
    if (e.key === SOUND_PREF_STORAGE_KEY) {
      listener(isSoundEnabled());
    }
  };

  window.addEventListener(SOUND_PREF_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(SOUND_PREF_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * Plays a synthesized, non-intrusive Web Audio sound effect for MCP or UI events.
 */
export function playStudioSound(
  type: StudioSoundType,
  options: { force?: boolean } = {}
): void {
  if (typeof window === "undefined") return;
  if (!options.force && !isSoundEnabled()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const scheduleNotes = () => {
    const steps = SOUND_PRESETS[type];
    if (!steps) return;
    const now = ctx.currentTime;

    for (const step of steps) {
      const startTime = now + step.delay;
      const endTime = startTime + step.duration;

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = step.type ?? "sine";
      osc.frequency.setValueAtTime(step.freq, startTime);
      if (step.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(step.slideTo, endTime);
      }

      // Smooth attack & exponential decay to prevent clicks
      gainNode.gain.setValueAtTime(0.0001, startTime);
      gainNode.gain.linearRampToValueAtTime(step.gain, startTime + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(endTime + 0.01);
    }
  };

  try {
    if (ctx.state === "suspended") {
      void ctx.resume().then(scheduleNotes).catch(() => {});
    } else {
      scheduleNotes();
    }
  } catch {
    // Ignore audio playback errors in headless/restricted environments
  }
}

/**
 * Maps an MCP live-sync action to the corresponding studio sound effect.
 */
export function getMcpActionSound(
  action: "create" | "update" | "patch" | "restore" | "delete"
): StudioSoundType {
  switch (action) {
    case "create":
      return "mcp-create";
    case "restore":
      return "mcp-restore";
    case "delete":
      return "mcp-delete";
    case "update":
    case "patch":
    default:
      return "mcp-update";
  }
}
