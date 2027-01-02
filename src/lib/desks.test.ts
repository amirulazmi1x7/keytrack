import { describe, expect, it } from "vitest";
import { pickCurrentDesk, servesText, type Desk } from "./desks";

const ogg: Desk = { id: "1", name: "Ogg", halls: ["Ogg"] };
const chadbourne: Desk = {
  id: "2",
  name: "Chadbourne",
  halls: ["Barnard", "Chadbourne"],
};

describe("pickCurrentDesk", () => {
  it("uses the desk the worker picked last", () => {
    expect(pickCurrentDesk([ogg, chadbourne], "2")).toBe(chadbourne);
  });

  it("falls back to the first desk when none is picked or it was removed", () => {
    expect(pickCurrentDesk([ogg, chadbourne], null)).toBe(ogg);
    expect(pickCurrentDesk([ogg], "2")).toBe(ogg);
  });

  it("returns null for a worker with no desks", () => {
    expect(pickCurrentDesk([], null)).toBeNull();
  });
});

describe("servesText", () => {
  it("lists the halls in plain words", () => {
    expect(servesText(ogg)).toBe("Serves Ogg");
    expect(servesText(chadbourne)).toBe("Serves Barnard and Chadbourne");
    expect(servesText({ ...ogg, halls: [] })).toBe("Serves no halls yet");
  });
});
