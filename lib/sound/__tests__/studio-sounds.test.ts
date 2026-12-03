import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  getMcpActionSound,
  isSoundEnabled,
  playStudioSound,
  setSoundEnabled,
  toggleSoundEnabled,
} from "../studio-sounds";

describe("studio-sounds", () => {
  const originalWindow = globalThis.window;
  let storageMap: Map<string, string>;
  let oscStarts: number;
  let dispatchedEvents: string[];

  beforeEach(() => {
    storageMap = new Map<string, string>();
    oscStarts = 0;
    dispatchedEvents = [];

    class MockAudioContext {
      state = "running";
      currentTime = 0;
      destination = {};
      resume = async () => {};
      createOscillator() {
        return {
          type: "sine",
          frequency: {
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
          start: () => {
            oscStarts += 1;
          },
          stop: () => {},
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
        };
      }
    }

    (globalThis as unknown as { window: unknown }).window = {
      AudioContext: MockAudioContext,
      localStorage: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
      },
      dispatchEvent: (evt: Event) => {
        dispatchedEvents.push(evt.type);
        return true;
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });

  afterEach(() => {
    (globalThis as unknown as { window: unknown }).window = originalWindow;
  });

  it("maps MCP actions to distinct sound types", () => {
    expect(getMcpActionSound("create")).toBe("mcp-create");
    expect(getMcpActionSound("update")).toBe("mcp-update");
    expect(getMcpActionSound("patch")).toBe("mcp-update");
    expect(getMcpActionSound("restore")).toBe("mcp-restore");
    expect(getMcpActionSound("delete")).toBe("mcp-delete");
  });

  it("persists sound enabled preference in localStorage", () => {
    expect(isSoundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(isSoundEnabled()).toBe(false);
    expect(dispatchedEvents).toContain("studio:sound-preference-changed");

    const next = toggleSoundEnabled();
    expect(next).toBe(true);
    expect(isSoundEnabled()).toBe(true);
  });

  it("plays Web Audio oscillators when enabled and skips when muted", () => {
    playStudioSound("mcp-create");
    expect(oscStarts).toBe(2);

    setSoundEnabled(false);
    playStudioSound("mcp-update");
    expect(oscStarts).toBe(2);

    playStudioSound("mcp-update", { force: true });
    expect(oscStarts).toBe(4);
  });
});
