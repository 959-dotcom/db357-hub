import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COUPON_LAUNCH_PATH,
  couponDeskAction,
  couponHandoffDocument,
  signCouponHandoff,
  verifyCouponHandoff,
} from "./couponHandoff.ts";

const SECRET = "handoff-test-secret-32-characters!";
const NOW = 1_700_000_000_000;
const JTI = "fixed-jti-value-0001";
const TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJjb3Vwb24iLCJlbWFpbCI6InBlcnNvbkBleGFtcGxlLmNvbSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAwMDYwLCJqdGkiOiJmaXhlZC1qdGktdmFsdWUtMDAwMSJ9.YsiyUVUarU-M-uQ2jiDhLiyKQWak7aefesK-AR2K-dI";
const LOAN_TOKEN =
  "v1.eyJpc3MiOiJkYjM1Ny1odWIiLCJhdWQiOiJsb2FuIiwiZW1haWwiOiJwZXJzb25AZXhhbXBsZS5jb20iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiZml4ZWQtanRpLXZhbHVlLTAwMDEifQ.IyPWZwHzxqCttx7O32B0FBTfLLb5enngamUelWpaICI";

describe("coupon handoff token", () => {
  it("matches the token Coupon verifies", () => {
    const token = signCouponHandoff("Person@Example.com", SECRET, { nowMs: NOW, jti: JTI });
    assert.equal(token, TOKEN);
    assert.equal(verifyCouponHandoff(TOKEN, SECRET, NOW)?.email, "person@example.com");
    assert.equal(verifyCouponHandoff(TOKEN, SECRET, NOW + 120_000), null);
    assert.equal(verifyCouponHandoff(LOAN_TOKEN, SECRET, NOW), null);
  });

  it("posts only to Coupon Desk and keeps the secret out of the page", () => {
    assert.equal(COUPON_LAUNCH_PATH, "/auth/coupon-handoff");
    assert.equal(couponDeskAction(""), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("https://evil.example/steal"), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("https://app.db357.com"), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("https://app.db357.com/dashboard"), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("http://app.db357.com"), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("https://loan.db357.com"), "https://app.db357.com/auth/hub");
    assert.equal(couponDeskAction("http://localhost:3002"), "http://localhost:3002/auth/hub");
    assert.equal(couponDeskAction("https://127.0.0.1:3002"), "https://127.0.0.1:3002/auth/hub");
    const page = couponHandoffDocument(TOKEN, couponDeskAction(""));
    assert.match(page, /action="https:\/\/app\.db357\.com\/auth\/hub"/);
    assert.match(page, new RegExp(`value="${TOKEN}"`));
    assert.equal(page.includes(SECRET), false);
  });
});
