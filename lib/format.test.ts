import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { greeting } from "./format.ts";

describe("greeting", () => {
  it("uses Asia/Bangkok hours instead of the server clock", () => {
    // 23:04 UTC is 06:04 in Bangkok. The server UTC hour used to say evening.
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T23:04:00.000Z")), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T04:59:00.000Z")), "Good morning, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T05:00:00.000Z")), "Good afternoon, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T09:59:00.000Z")), "Good afternoon, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T10:00:00.000Z")), "Good evening, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T16:59:00.000Z")), "Good evening, Aurelia");
    assert.equal(greeting("Aurelia Voss", new Date("2026-12-13T17:00:00.000Z")), "Good morning, Aurelia");
  });
});
