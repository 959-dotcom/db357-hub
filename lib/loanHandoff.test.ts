import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LOAN_LAUNCH_PATH,
  loanDeskAction,
  loanHandoffDocument,
  signLoanHandoff,
  verifyLoanHandoff,
} from "./loanHandoff.ts";

const SECRET = "handoff-test-secret-32-characters!";
const NOW = 1_700_000_000_000;
const JTI = "fixed-jti-value-0001";
const TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJsb2FuIiwiZW1haWwiOiJwZXJzb25AZXhhbXBsZS5jb20iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiZml4ZWQtanRpLXZhbHVlLTAwMDEifQ.IyPWZwHzxqCttx7O32B0FBTfLLb5enngamUelWpaICI";
const LAND_TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJsYW5kIiwiZW1haWwiOiJwZXJzb25AZXhhbXBsZS5jb20iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiZml4ZWQtanRpLXZhbHVlLTAwMDEifQ.0Ugo07AYBz_2b6C20KOC2btwAM5XaDeZalRUyAc0zo0";

describe("loan handoff token", () => {
  it("matches the token Loan verifies", () => {
    const token = signLoanHandoff("Person@Example.com", SECRET, { nowMs: NOW, jti: JTI });
    assert.equal(token, TOKEN);
    assert.equal(verifyLoanHandoff(TOKEN, SECRET, NOW)?.email, "person@example.com");
    assert.equal(verifyLoanHandoff(TOKEN, SECRET, NOW + 120_000), null);
    assert.equal(verifyLoanHandoff(LAND_TOKEN, SECRET, NOW), null);
  });

  it("posts only to Loan Book and keeps the secret out of the page", () => {
    assert.equal(LOAN_LAUNCH_PATH, "/auth/loan-handoff");
    assert.equal(loanDeskAction(""), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("https://evil.example/steal"), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("https://loan.db357.com"), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("https://loan.db357.com/dashboard"), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("http://loan.db357.com"), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("https://app.db357.com"), "https://loan.db357.com/auth/hub");
    assert.equal(loanDeskAction("http://localhost:3001"), "http://localhost:3001/auth/hub");
    assert.equal(loanDeskAction("http://127.0.0.1:3001"), "http://127.0.0.1:3001/auth/hub");
    const page = loanHandoffDocument(TOKEN, loanDeskAction(""));
    assert.match(page, /action="https:\/\/loan\.db357\.com\/auth\/hub"/);
    assert.match(page, new RegExp(`value="${TOKEN}"`));
    assert.equal(page.includes(SECRET), false);
  });
});
