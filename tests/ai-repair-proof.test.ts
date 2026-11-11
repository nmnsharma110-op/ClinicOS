import { expect, test } from "bun:test";
import { fdiToUniversal } from "../src/lib/dentalNotation";

test("AI repair proof: FDI 16 maps to Universal 3", () => {
  expect(fdiToUniversal(16)).toBe("3");
});
