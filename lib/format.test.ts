import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatClock, formatWhen, greeting, remainingLabel } from "./format.ts";

const MORNING = new Date("2026-12-14T02:30:00.000Z");
const AFTERNOON = new Date("2026-12-14T05:00:00.000Z");
const EVENING = new Date("2026-12-14T10:00:00.000Z");
const AFTER_MIDNIGHT = new Date("2026-12-13T17:30:00.000Z");

describe("Bangkok desk time", () => {
  it("greets from the Asia/Bangkok hour, not the machine hour", () => {
    assert.equal(greeting("Aurelia Voss", MORNING), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", AFTERNOON), "Good afternoon, Aurelia");
    assert.equal(greeting("Aurelia Voss", EVENING), "Good evening, Aurelia");
    assert.equal(greeting("Aurelia Voss", AFTER_MIDNIGHT), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T23:04:00.000Z")), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T04:59:00.000Z")), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T05:00:00.000Z")), "Good afternoon, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T09:59:00.000Z")), "Good afternoon, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T10:00:00.000Z")), "Good evening, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T16:59:00.000Z")), "Good evening, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T17:00:00.000Z")), "Good morning, Aurelia");
  });

  it("prints ledger times in a fixed locale and Asia/Bangkok", () => {
    assert.equal(formatWhen("2026-12-14T02:30:00.000Z"), "14 Dec, 09:30");
    assert.equal(formatWhen("2026-12-14T05:00:00.000Z"), "14 Dec, 12:00");
    assert.equal(formatWhen("2026-12-14T10:00:00.000Z"), "14 Dec, 17:00");
    assert.equal(formatWhen("2026-12-13T17:00:00.000Z"), "14 Dec, 00:00");
    assert.equal(formatWhen("2026-12-13T17:30:00.000Z"), "14 Dec, 00:30");
    assert.equal(formatWhen("2026-09-01T00:00:00.000Z"), "01 Sep, 07:00");
    assert.equal(formatWhen(null), "—");
    assert.equal(formatWhen("not-a-date"), "—");
  });

  it("prints the header clock in 24-hour Bangkok time", () => {
    assert.equal(formatClock(MORNING), "09:30");
    assert.equal(formatClock(AFTER_MIDNIGHT), "00:30");
  });

  it("counts a lock from the instant it is given", () => {
    assert.equal(remainingLabel("2026-12-14T02:30:45.000Z", MORNING.getTime()), "00:45");
  });
});
