import { getThresholdMinutes, IncidentFilter } from "./incidentFilter";

type ResolutionDecision =
  | { shouldNotify: true; thresholdMinutes: number }
  | {
      shouldNotify: false;
      reason: "below_threshold" | "filtered";
      thresholdMinutes: number;
    };

function getResolutionDecision(
  incident: { monitorId: number; startedAt: string; hasBeenNotified: boolean },
  durationInMs: number,
  filters: IncidentFilter[],
  defaultMinutes: number,
): ResolutionDecision {
  const threshold = getThresholdMinutes(incident, filters, defaultMinutes);
  if (
    incident.hasBeenNotified ||
    durationInMs > threshold.minutes * 60 * 1000
  ) {
    return { shouldNotify: true, thresholdMinutes: threshold.minutes };
  }
  return {
    shouldNotify: false,
    reason: threshold.filter ? "filtered" : "below_threshold",
    thresholdMinutes: threshold.minutes,
  };
}

export { getResolutionDecision };
export type { ResolutionDecision };
