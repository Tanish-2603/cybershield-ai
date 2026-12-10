import { describe, expect, it } from "vitest";
import { analyzePassword } from "./password";

describe("local password analyser", () => {
  it("flags a common word plus a year as weak", () => {
    const result = analyzePassword("Summer2024!");
    expect(result.score).toBeLessThan(40);
    expect(result.hasCommonPattern).toBe(true);
    expect(result.strength).toBe("Very weak");
    expect(result.crackTimes.offline).toBe("instant");
  });

  it("rewards a long multi-word passphrase", () => {
    const result = analyzePassword("violet-harbor-canvas-otter-91");
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.checks.find((check) => check.label.includes("12 characters"))?.passed).toBe(true);
  });

  it("never returns a score outside 0-100", () => {
    for (const value of ["", "a", "aaaa", "P@ssw0rd!".repeat(30), "correct horse battery staple"]) {
      const result = analyzePassword(value);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    }
  });

  it("marks the literal common password as compromised", () => {
    const result = analyzePassword("password");
    expect(result.score).toBeLessThanOrEqual(10);
    expect(result.checks.find((check) => check.label.includes("common"))?.passed).toBe(false);
    expect(result.suggestions[0]).toMatch(/change this immediately/i);
  });

  it("does not expose the value in any returned field", () => {
    const secret = "MyUniqueSecret123!";
    const result = analyzePassword(secret);
    const serialised = JSON.stringify(result);
    expect(serialised).not.toContain(secret);
  });
});
