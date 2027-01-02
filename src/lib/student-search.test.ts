import { describe, expect, it } from "vitest";
import {
  countText,
  placeText,
  readSearch,
  roomText,
  type FoundStudent,
} from "./student-search";

describe("readSearch", () => {
  it("reads a name as words, in any order and spacing", () => {
    expect(readSearch("  alex   ch ")).toEqual({
      kind: "name",
      words: ["alex", "ch"],
    });
  });

  it("reads digits as a student ID, even with spaces or dashes", () => {
    expect(readSearch("0000004821")).toEqual({
      kind: "id",
      digits: "0000004821",
    });
    expect(readSearch("000 000-4821")).toEqual({
      kind: "id",
      digits: "0000004821",
    });
  });

  it("waits for 2 letters or 4 digits", () => {
    for (const text of ["", "  ", "a", "482"]) {
      expect(readSearch(text)).toBeNull();
    }
    expect(readSearch("al")).not.toBeNull();
    expect(readSearch("4821")).not.toBeNull();
  });

  it("drops symbols that would match everyone", () => {
    for (const text of ["%%", "**", "__", "a%"]) {
      expect(readSearch(text)).toBeNull();
    }
  });

  it("keeps accents, hyphens and apostrophes in names", () => {
    expect(readSearch("Zoë O'Neil-Smith")).toEqual({
      kind: "name",
      words: ["Zoë", "O'Neil-Smith"],
    });
  });
});

const ogg = { id: "1", name: "Ogg", halls: ["Ogg"] };
const chadbourne = {
  id: "2",
  name: "Chadbourne",
  halls: ["Barnard", "Chadbourne"],
};
const alex: FoundStudent = {
  id: "s1",
  name: "Alex Chen",
  hall: "Ogg",
  room: "305",
  idEnding: "4821",
};

describe("wording", () => {
  it("names the hall, or the desk when it serves several halls", () => {
    expect(placeText(ogg)).toBe("in Ogg Hall");
    expect(placeText(chadbourne)).toBe("at the Chadbourne desk");
  });

  it("adds the hall to the room only when asked", () => {
    expect(roomText(alex)).toBe("Room 305 · Student ID ending 4821");
    expect(roomText(alex, { withHall: true })).toBe(
      "Ogg Hall, Room 305 · Student ID ending 4821",
    );
  });

  it("counts the matches", () => {
    expect(countText(1, ogg, "ben")).toBe("1 student in Ogg Hall matches “ben”");
    expect(countText(3, ogg, "alex ch")).toBe(
      "3 students in Ogg Hall match “alex ch”",
    );
    expect(countText(0, ogg, "alx")).toBe("No students in Ogg Hall match “alx”");
  });
});
