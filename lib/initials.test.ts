import { describe, expect, it } from "vitest";
import { getInitials } from "./initials";

describe("getInitials", () => {
  it("zwraca inicjały z dwóch pierwszych słów oraz pojedynczego słowa", () => {
    expect(getInitials("Jan Kowalski")).toBe("JK");
    expect(getInitials("Admin")).toBe("A");
    expect(getInitials("dr Anna Maria Mazur")).toBe("DA");
  });

  it("obsługuje białe znaki i polskie znaki diakrytyczne", () => {
    expect(getInitials("  Łukasz   Żak  ")).toBe("ŁŻ");
    expect(getInitials("   ")).toBe("?");
    expect(getInitials("")).toBe("?");
  });
});
