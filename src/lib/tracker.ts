import { logger } from "./logger";

type TrackerEvent =
  | {
      eventType: "INCIDENT_STARTED";
      monitorId: number;
      monitorName: string;
      monitorGroup: string;
      cause: string;
      isSensitive: boolean;
      notified: boolean;
    }
  | {
      eventType: "INCIDENT_RESOLVED";
      monitorId: number;
      monitorName: string;
      durationMinutes: number;
      notified: boolean;
      reason?: "below_threshold" | "filtered";
      thresholdMinutes: number;
    }
  | {
      eventType: "INCIDENT_RESOLUTION_WITHOUT_ONGOING_INCIDENT";
      monitorId: number;
      monitorName: string;
      monitorGroup: string;
    }
  | {
      eventType: "INCIDENT_START_NOTIFIED";
      monitorId: number;
      monitorName: string;
      durationMinutes: number;
    }
  | {
      eventType: "NOTIFICATION_FAILED";
      monitorId: number;
      monitorName: string;
      step: "start" | "resolution";
    };

const tracker = { track };

// Logs a business event as "[tracker] <EVENT_TYPE> <params as JSON>", so that events
// can be searched by type in the logs.
function track(event: TrackerEvent) {
  const { eventType, ...params } = event;
  const line = `[tracker] ${eventType} ${JSON.stringify(params)}`;
  if (eventType === "NOTIFICATION_FAILED") {
    logger.error(line);
  } else {
    logger.info(line);
  }
}

export { tracker };
export type { TrackerEvent };
