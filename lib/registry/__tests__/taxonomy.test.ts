import { describe, it, expect, beforeEach } from "bun:test";
import {
  COMPONENT_TYPES,
  MAX_TAGS_PER_COMPONENT,
  generateComponentTags,
  inferComponentType,
  normalizeComponentType,
  normalizeTag,
  normalizeTags,
} from "../taxonomy";
import { useStudioStore } from "@/lib/store/studio-store";

describe("Registry Taxonomy (Type + 5-Tag System)", () => {
  describe("constants", () => {
    it("exports canonical COMPONENT_TYPES and MAX_TAGS_PER_COMPONENT = 5", () => {
      expect(COMPONENT_TYPES).toEqual([
        "UI",
        "Block",
        "Button",
        "Hook",
        "Icon",
        "Effect",
      ]);
      expect(MAX_TAGS_PER_COMPONENT).toBe(5);
    });
  });

  describe("normalizeComponentType", () => {
    it("normalizes canonical types case-insensitively", () => {
      expect(normalizeComponentType("UI")).toBe("UI");
      expect(normalizeComponentType("ui")).toBe("UI");
      expect(normalizeComponentType("block")).toBe("Block");
      expect(normalizeComponentType("BUTTON")).toBe("Button");
      expect(normalizeComponentType("hook")).toBe("Hook");
      expect(normalizeComponentType("Icon")).toBe("Icon");
      expect(normalizeComponentType("effect")).toBe("Effect");
    });

    it("maps legacy categories and falls back to UI", () => {
      expect(normalizeComponentType("Buttons")).toBe("Button");
      expect(normalizeComponentType("Hero")).toBe("Block");
      expect(normalizeComponentType("Heroes")).toBe("Block");
      expect(normalizeComponentType("Navigation")).toBe("Block");
      expect(normalizeComponentType("Effects")).toBe("Effect");
      expect(normalizeComponentType("Cards")).toBe("UI");
      expect(normalizeComponentType("Badges")).toBe("UI");
      expect(normalizeComponentType("Inputs")).toBe("UI");
      expect(normalizeComponentType("Forms")).toBe("UI");
      expect(normalizeComponentType("Widgets")).toBe("UI");
      expect(normalizeComponentType(null)).toBe("UI");
      expect(normalizeComponentType(undefined)).toBe("UI");
      expect(normalizeComponentType("unknown-type")).toBe("UI");
    });
  });

  describe("inferComponentType", () => {
    it("maps legacy categories to canonical ComponentTypes", () => {
      expect(inferComponentType({ category: "Buttons", name: "Shimmer" })).toBe("Button");
      expect(inferComponentType({ category: "Hero", name: "Landing" })).toBe("Block");
      expect(inferComponentType({ category: "Heroes", name: "Ink Orbit" })).toBe("Block");
      expect(inferComponentType({ category: "Navigation", name: "Top Nav" })).toBe("Block");
      expect(inferComponentType({ category: "Effects", name: "Aurora" })).toBe("Effect");
      expect(inferComponentType({ category: "Cards", name: "Spotlight Card" })).toBe("UI");
      expect(inferComponentType({ category: "Badges", name: "Status Pill" })).toBe("UI");
      expect(inferComponentType({ category: "Inputs", name: "Wheel Switch" })).toBe("UI");
      expect(inferComponentType({ category: "Forms", name: "Waitlist" })).toBe("UI");
      expect(inferComponentType({ category: "Widgets", name: "Metric" })).toBe("UI");
    });

    it("detects Hooks from use* naming and code without false positives on User*", () => {
      expect(inferComponentType({ name: "useDebounce" })).toBe("Hook");
      expect(inferComponentType({ name: "use-media-query" })).toBe("Hook");
      expect(
        inferComponentType({
          name: "Custom Utility",
          code: "export function useClickOutside() { return null; }",
        })
      ).toBe("Hook");
      expect(inferComponentType({ name: "UserProfileCard" })).toBe("UI");
      expect(inferComponentType({ name: "UserCard" })).toBe("UI");
    });

    it("detects Icons, Buttons, Blocks, Effects, and falls back to UI", () => {
      expect(inferComponentType({ name: "SparklesIcon" })).toBe("Icon");
      expect(inferComponentType({ name: "arrow-right-icon" })).toBe("Icon");
      expect(inferComponentType({ name: "IconButton" })).toBe("Button");
      expect(inferComponentType({ name: "Kinetic Navbar" })).toBe("Block");
      expect(inferComponentType({ name: "Particle Shader Effect" })).toBe("Effect");
      expect(inferComponentType({ name: "Spotlight Card" })).toBe("UI");
      expect(inferComponentType({ name: "Untitled Component" })).toBe("UI");
      expect(inferComponentType({})).toBe("UI");
    });
  });

  describe("normalizeTag & normalizeTags", () => {
    it("normalizes single tags to lowercase kebab-case without leading #", () => {
      expect(normalizeTag("  #Button  ")).toBe("button");
      expect(normalizeTag("##Framer Motion")).toBe("framer-motion");
      expect(normalizeTag("framerMotion")).toBe("framer-motion");
      expect(normalizeTag("  React_Hook!! ")).toBe("react-hook");
      expect(normalizeTag("###   ")).toBe("");
    });

    it("deduplicates and caps tags at MAX_TAGS_PER_COMPONENT (5)", () => {
      const normalized = normalizeTags([
        "#Button",
        "button",
        "Framer Motion",
        "3D",
        "Glass",
        "Tailwind",
        "Extra Tag",
      ]);
      expect(normalized).toEqual([
        "button",
        "framer-motion",
        "3d",
        "glass",
        "tailwind",
      ]);
      expect(normalized.length).toBe(5);
      expect(normalizeTags(["a", "b", "c", "d"], 2)).toEqual(["a", "b"]);
      expect(normalizeTags(["a", "b", "c", "d", "e", "f"], 99).length).toBe(5);
      expect(normalizeTags(undefined)).toEqual([]);
    });
  });

  describe("generateComponentTags", () => {
    it("deterministically generates up to 5 meaningful tags with existingTags prioritized", () => {
      const input = {
        name: "Aurora Shimmer Button",
        description: "Interactive button with glowing gradient border",
        category: "Buttons",
        dependencies: ["framer-motion", "lucide-react"],
        existingTags: ["#CTA", "Neon Glow"],
      };
      const first = generateComponentTags(input);
      const second = generateComponentTags(input);

      expect(first).toEqual(second);
      expect(first.length).toBe(5);
      expect(first[0]).toBe("cta");
      expect(first[1]).toBe("neon-glow");
      expect(first).toContain("button");
    });

    it("pads sparse inputs with sensible domain tags and never exceeds 5", () => {
      const sparse = generateComponentTags({ name: "Blank" });
      expect(sparse.length).toBe(5);
      expect(new Set(sparse).size).toBe(5);

      const overflow = generateComponentTags({
        name: "Mega Component",
        existingTags: ["one", "two", "three", "four", "five", "six", "seven"],
      });
      expect(overflow).toEqual(["one", "two", "three", "four", "five"]);
    });
  });

  describe("store integration (create, update, seedRepoSummaries, hydrateFromProjectRepo)", () => {
    beforeEach(() => {
      useStudioStore.setState((state) => ({
        ...state,
        userComponents: {},
        recentComponentIds: [],
      }));
    });

    it("infers and normalizes componentType and tags in createComponent and updateComponentMetadata", () => {
      const store = useStudioStore.getState();
      const id = store.createComponent({
        name: "useWindowSize",
        description: "Reactive viewport dimensions hook",
        category: "Custom",
      });

      const created = useStudioStore.getState().userComponents[id];
      expect(created.componentType).toBe("Hook");
      expect(Array.isArray(created.tags)).toBe(true);
      expect(created.tags!.length).toBeGreaterThan(0);
      expect(created.tags!.length).toBeLessThanOrEqual(5);

      const explicitId = store.createComponent({
        name: "Glass CTA",
        componentType: "Button",
        tags: ["#Hero CTA", "hero-cta", "Glass", "Glow", "Tailwind", "Extra1", "Extra2"],
      });
      const explicitComp = useStudioStore.getState().userComponents[explicitId];
      expect(explicitComp.componentType).toBe("Button");
      expect(explicitComp.tags).toEqual([
        "hero-cta",
        "glass",
        "glow",
        "tailwind",
        "extra1",
      ]);

      store.updateComponentMetadata(explicitId, {
        componentType: "Effect",
        tags: ["##Particle", "Shader", "WebGL"],
      });
      const updated = useStudioStore.getState().userComponents[explicitId];
      expect(updated.componentType).toBe("Effect");
      expect(updated.tags).toEqual(["particle", "shader", "webgl"]);
    });

    it("normalizes and infers componentType and tags in seedRepoSummaries and hydrateFromProjectRepo", async () => {
      useStudioStore.getState().seedRepoSummaries([
        {
          id: "train-window-hero",
          repoSlug: "train-window-hero",
          name: "TrainWindowHero",
          description: "Atmospheric SaaS hero section",
          category: "Hero",
          createdAt: 1000,
          updatedAt: 2000,
          lastRepoSyncAt: 2000,
          dependencies: ["framer-motion", "lucide-react"],
        },
        {
          id: "custom-effect-bg",
          repoSlug: "custom-effect-bg",
          name: "Aurora Mesh",
          description: "Shader effect",
          category: "Effects",
          componentType: "Effect",
          tags: ["#Aurora", "Mesh", "Shader", "Glow", "Gradient", "Overflow"],
          createdAt: 1000,
          updatedAt: 2000,
          lastRepoSyncAt: 2000,
          dependencies: [],
        },
      ]);

      let components = useStudioStore.getState().userComponents;
      expect(components["train-window-hero"].componentType).toBe("Block");
      expect(components["train-window-hero"].tags!.length).toBe(5);
      expect(components["custom-effect-bg"].componentType).toBe("Effect");
      expect(components["custom-effect-bg"].tags).toEqual([
        "aurora",
        "mesh",
        "shader",
        "glow",
        "gradient",
      ]);

      const originalFetch = globalThis.fetch;
      const originalWindow = (globalThis as { window?: unknown }).window;
      (globalThis as { window?: unknown }).window = globalThis;
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            success: true,
            totalComponents: 1,
            summaries: [
              {
                id: "sparkles-icon",
                repoSlug: "sparkles-icon",
                name: "SparklesIcon",
                description: "Animated SVG sparkle icon",
                category: "Custom",
                createdAt: 3000,
                updatedAt: 3000,
                lastRepoSyncAt: 3000,
                dependencies: [],
              },
            ],
          }),
          { status: 200 }
        )) as unknown as typeof fetch;

      try {
        await useStudioStore.getState().hydrateFromProjectRepo();
        components = useStudioStore.getState().userComponents;
        expect(components["sparkles-icon"].componentType).toBe("Icon");
        expect(components["sparkles-icon"].tags!.length).toBe(5);
      } finally {
        globalThis.fetch = originalFetch;
        if (originalWindow === undefined) {
          delete (globalThis as { window?: unknown }).window;
        } else {
          (globalThis as { window?: unknown }).window = originalWindow;
        }
      }
    });
  });
});
