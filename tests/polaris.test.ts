import { describe, expect, it } from "vitest";
import { polarisFlag } from "../app/lib/polaris";

describe("polarisFlag", () => {
  it("omits boolean attributes when the flag is false", () => {
    expect(polarisFlag(false)).toBeUndefined();
  });

  it("sets boolean attributes only when the flag is true", () => {
    expect(polarisFlag(true)).toBe(true);
  });
});
