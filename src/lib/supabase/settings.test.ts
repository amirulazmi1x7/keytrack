import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseSettings } from "./settings";

afterEach(() => vi.unstubAllEnvs());

describe("getSupabaseSettings", () => {
  it("returns the address and key when both are set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "example");
    expect(getSupabaseSettings()).toEqual({
      url: "http://db.test",
      key: "example",
    });
  });

  it.each([
    ["", ""],
    ["http://db.test", ""],
    ["", "example"],
  ])("returns null when a setting is missing (%j, %j)", (url, key) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key);
    expect(getSupabaseSettings()).toBeNull();
  });
});
