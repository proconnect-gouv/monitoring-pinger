import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { IncidentFilter } from "./incidentFilter";
import { getResolutionDecision } from "./incidentNotification";

const OPENDESK_ID = 797674539;
const filters: IncidentFilter[] = [
  { monitorId: OPENDESK_ID, minutes: 120, from: "03:30", to: "04:30" },
];
const MINUTE = 60 * 1000;

describe("getResolutionDecision", () => {
  it("notifies a short incident whose start has been notified", () => {
    const result = getResolutionDecision(
      {
        monitorId: 123,
        startedAt: "2026-11-13T13:00:00.000Z",
        hasBeenNotified: true,
      },
      1 * MINUTE,
      filters,
      20,
    );
    assert.deepEqual(result, { shouldNotify: true, thresholdMinutes: 20 });
  });

  it("notifies an incident not notified yet that lasted longer than the threshold", () => {
    const result = getResolutionDecision(
      {
        monitorId: 123,
        startedAt: "2026-11-13T13:00:00.000Z",
        hasBeenNotified: false,
      },
      21 * MINUTE,
      filters,
      20,
    );
    assert.deepEqual(result, { shouldNotify: true, thresholdMinutes: 20 });
  });

  it("does not notify an incident not notified that lasted less than the threshold", () => {
    const result = getResolutionDecision(
      {
        monitorId: 123,
        startedAt: "2026-11-13T13:00:00.000Z",
        hasBeenNotified: false,
      },
      19 * MINUTE,
      filters,
      20,
    );
    assert.deepEqual(result, {
      shouldNotify: false,
      reason: "below_threshold",
      thresholdMinutes: 20,
    });
  });

  it("does not notify a filtered incident that lasted less than the filter threshold", () => {
    const result = getResolutionDecision(
      {
        monitorId: OPENDESK_ID,
        startedAt: "2026-11-13T02:52:00.000Z", // 03:52 Paris
        hasBeenNotified: false,
      },
      30 * MINUTE,
      filters,
      20,
    );
    assert.deepEqual(result, {
      shouldNotify: false,
      reason: "filtered",
      thresholdMinutes: 120,
    });
  });
});
