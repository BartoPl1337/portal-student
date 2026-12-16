import { afterEach, describe, expect, it, vi } from "vitest";
import {
  endDemoSession,
  hasDemoCookie,
  isDemoModeEnabled,
  startDemoSession,
} from "./demo-mode";

describe("isDemoModeEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("domyślnie udostępnia demo także na produkcji", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", undefined);
    expect(isDemoModeEnabled()).toBe(true);
    expect(isDemoModeEnabled("")).toBe(true);
  });

  it("respektuje jawną flagę NEXT_PUBLIC_DEMO_MODE", () => {
    expect(isDemoModeEnabled("true")).toBe(true);
    expect(isDemoModeEnabled("false")).toBe(false);
  });
});

describe("hasDemoCookie", () => {
  it("ustawia ciasteczko po wyborze demo i usuwa je przy wyjściu", () => {
    startDemoSession();
    expect(document.cookie).toContain("portal-demo=1");
    endDemoSession();
    expect(document.cookie).not.toContain("portal-demo=");
  });

  it("wymaga ciasteczka portal-demo o wartości 1", () => {
    expect(hasDemoCookie([{ name: "portal-demo", value: "1" }])).toBe(true);
    expect(hasDemoCookie([{ name: "portal-demo", value: "" }])).toBe(false);
    expect(hasDemoCookie([{ name: "other", value: "1" }])).toBe(false);
    expect(hasDemoCookie([])).toBe(false);
  });
});
