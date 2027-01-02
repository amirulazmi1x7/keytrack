import { describe, expect, it } from "vitest";
import { homePathFor } from "./roles";

describe("homePathFor", () => {
  it.each([
    ["student", "/student"],
    ["desk", "/desk"],
    ["key_shop", "/key-shop"],
    ["admin", "/admin"],
  ] as const)("sends %s to %s", (role, path) => {
    expect(homePathFor(role)).toBe(path);
  });
});
