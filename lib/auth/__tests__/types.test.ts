import { describe, expect, it } from "bun:test";
import { hasRequiredRole, toTenantSlug } from "../types";

describe("hasRequiredRole", () => {
  it("enforces strict role hierarchy viewer < editor < admin < owner", () => {
    expect(hasRequiredRole("owner", "owner")).toBe(true);
    expect(hasRequiredRole("owner", "viewer")).toBe(true);
    expect(hasRequiredRole("admin", "owner")).toBe(false);
    expect(hasRequiredRole("admin", "admin")).toBe(true);
    expect(hasRequiredRole("admin", "editor")).toBe(true);
    expect(hasRequiredRole("editor", "admin")).toBe(false);
    expect(hasRequiredRole("editor", "editor")).toBe(true);
    expect(hasRequiredRole("viewer", "editor")).toBe(false);
    expect(hasRequiredRole("viewer", "viewer")).toBe(true);
    expect(hasRequiredRole(null, "viewer")).toBe(false);
    expect(hasRequiredRole(undefined, "viewer")).toBe(false);
  });
});

describe("toTenantSlug", () => {
  it("normalizes names to clean lowercase kebab-case slugs", () => {
    expect(toTenantSlug("  Acme Design Studio!  ")).toBe("acme-design-studio");
    expect(toTenantSlug("Client___Portal 2026")).toBe("client-portal-2026");
    expect(toTenantSlug("---hello---")).toBe("hello");
  });
});
