import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { handoffContentSecurityPolicy } from "./handoffDocument.ts";
import {
  DMCK_LAUNCH_PATH,
  dmckDeskAction,
  dmckHandoffDocument,
  signDmckHandoff,
  verifyDmckHandoff,
} from "./dmckHandoff.ts";

const SECRET = "handoff-test-secret-32-characters!";
const NOW = 1_700_000_000_000;
const JTI = "fixed-jti-value-0001";
const TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJkbWNrIiwiZW1haWwiOiJwZXJzb25AZXhhbXBsZS5jb20iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiZml4ZWQtanRpLXZhbHVlLTAwMDEifQ.CiLOgS2seJ9QTIOeYKBQt8U5yY15lOMm0yj14IXg7Ts";
const LAND_TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJsYW5kIiwiZW1haWwiOiJwZXJzb25AZXhhbXBsZS5jb20iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiZml4ZWQtanRpLXZhbHVlLTAwMDEifQ.0Ugo07AYBz_2b6C20KOC2btwAM5XaDeZalRUyAc0zo0";

describe("dmck handoff token", () => {
  it("matches the token DM-CK verifies", () => {
    const token = signDmckHandoff("Person@Example.com", SECRET, { nowMs: NOW, jti: JTI });
    assert.equal(token, TOKEN);
    assert.equal(verifyDmckHandoff(TOKEN, SECRET, NOW)?.email, "person@example.com");
    assert.equal(verifyDmckHandoff(TOKEN, SECRET, NOW + 120_000), null);
    assert.equal(verifyDmckHandoff(LAND_TOKEN, SECRET, NOW), null);
  });

  it("posts only to DM-CK and keeps the secret out of the page", () => {
    assert.equal(DMCK_LAUNCH_PATH, "/auth/dmck-handoff");
    assert.equal(dmckDeskAction(""), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("https://evil.example/steal"), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("https://check.db357.com"), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("https://check.db357.com/dashboard"), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("http://check.db357.com"), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("https://spinlytics-db357.vercel.app"), "https://spinlytics-db357.vercel.app/auth/hub");
    assert.equal(dmckDeskAction("https://spinlytics-db357.vercel.app/other"), "https://spinlytics-db357.vercel.app/auth/hub");
    assert.equal(dmckDeskAction("https://www.db357.com/dmck"), "https://www.db357.com/dmck/auth/hub");
    assert.equal(dmckDeskAction("https://db357.com/dmck/"), "https://db357.com/dmck/auth/hub");
    assert.equal(dmckDeskAction("https://www.db357.com/dashboard"), "https://check.db357.com/auth/hub");
    assert.equal(dmckDeskAction("http://localhost:3000"), "http://localhost:3000/auth/hub");
    const page = dmckHandoffDocument(TOKEN, dmckDeskAction(""));
    assert.match(page, /action="https:\/\/check\.db357\.com\/auth\/hub"/);
    assert.match(page, new RegExp(`value="${TOKEN}"`));
    assert.equal(page.includes(SECRET), false);
    assertBrandedHandoff(page);
    assert.equal(
      handoffContentSecurityPolicy(dmckDeskAction("")),
      "default-src 'none'; base-uri 'none'; form-action https://check.db357.com; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:",
    );
    const route = readFileSync(new URL("../app/auth/dmck-handoff/route.ts", import.meta.url), "utf8");
    assert.match(route, /handoffContentSecurityPolicy\(/);
  });
});

function assertBrandedHandoff(page: string) {
  assert.match(page, /name="token"/);
  assert.match(page, /<noscript>[\s\S]*<button\b[\s\S]*<\/noscript>/);
  assert.match(page, /document\.forms\[0\]\.submit\(\)/);
  const visible = page.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "");
  assert.doesNotMatch(visible, /<button\b/i);
}
