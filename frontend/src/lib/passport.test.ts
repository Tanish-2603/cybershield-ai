import { describe, expect, it } from "vitest";
import type { Assessment } from "./types";
import { passportFilename, passportHtml, passportJson } from "./passport";
import { renderMarkdown } from "./utils";

const report: Assessment = {
  id: "abc123def456",
  category: "url",
  label: "http://paypal-verify.top/login",
  risk_score: 72,
  severity: "HIGH",
  threat_category: "Domain impersonation and lookalike infrastructure",
  summary: "Five indicators contributed 78 evidence points.",
  confidence: 86,
  indicators: [
    { id: "brand_paypal", label: "Possible Paypal impersonation", group: "domain", weight: 26, applied: 22, detail: "Brand in subdomain." },
    { id: "no_https", label: "No HTTPS", group: "transport", weight: 18, applied: 18, detail: "Scheme is http." },
  ],
  recommendations: ["Do not sign in.", "Open the official app."],
  methodology: ["Text-only parsing.", "Group caps applied."],
  meta: { host: "paypal-verify.top", visited: false },
  created_at: "2026-12-10T09:00:00+00:00",
};

describe("passport export", () => {
  it("escapes stored labels before printing", () => {
    const dangerous: Assessment = {
      ...report,
      label: '<img src=x onerror="alert(1)">',
      summary: "<script>alert('x')</script>",
    };
    const html = passportHtml(dangerous);
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("Cyber Risk Passport");
    expect(html).toContain("never opened");
  });

  it("exports only the report and a privacy notice", () => {
    const parsed = JSON.parse(passportJson(report)) as Record<string, unknown>;
    expect(parsed.issuer).toBe("CyberShield AI");
    expect(JSON.stringify(parsed)).not.toContain("hunter2");
    expect(parsed.notice).toMatch(/never transmitted/i);
  });

  it("builds a stable filename from category and timestamp", () => {
    expect(passportFilename(report, "md")).toBe(
      "cybershield-passport-url-2026-12-10-09-00-00.md",
    );
  });

  it("renders markdown safely", () => {
    const output = renderMarkdown("**bold** <img src=x onerror=alert(1)>");
    expect(output).toContain("<strong");
    expect(output).toContain("&lt;img");
    expect(output).not.toContain("<img");
  });
});
