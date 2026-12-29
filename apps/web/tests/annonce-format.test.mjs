import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fromInputValue,
  toInputValue,
} from "../src/modules/communication/annonces/utils/annonce.format.ts";

test("unchanged dates retain their seconds and daylight-saving offset", () => {
  const previousZone = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const original = "2024-11-03T06:30:45.123Z";
    const value = toInputValue(original);
    assert.equal(value, "2024-11-03T01:30");
    assert.equal(fromInputValue(value, original, false), original);
    assert.equal(
      fromInputValue("2024-11-03T02:30", original, true),
      "2024-11-03T07:30:00.000Z",
    );
    assert.equal(fromInputValue("", original, true), null);
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});
