import { IsNull } from "typeorm";
import { config } from "../../config";
import { dataSource } from "../../dataSource";
import { notificationService } from "../../lib/notification";
import { tracker } from "../../lib/tracker";
import { incidentDtoType } from "./incident.dto";
import { Incident } from "./incident.entity";
import { getThresholdMinutes } from "./incidentFilter";
import { getResolutionDecision } from "./incidentNotification";

function buildIncidentService() {
  const incidentRepository = dataSource.getRepository(Incident);

  const incidentService = {
    upsertIncident,
    checkAllIncidents,
  };

  return incidentService;

  async function upsertIncident(incidentDto: incidentDtoType) {
    switch (incidentDto.alertTypeFriendlyName) {
      case "Down":
        return startIncident(incidentDto);
      case "Up":
        return resolveIncident(incidentDto);
    }
  }

  async function startIncident(incidentDto: incidentDtoType) {
    const isSensitive =
      incidentDto.monitorGroup === config.SENSITIVE_MONITOR_GROUP;
    const incident = incidentRepository.create({
      monitorId: Number(incidentDto.monitorID),
      monitorName: incidentDto.monitorFriendlyName,
      cause: incidentDto.alertDetails,
      startedAt: new Date().toISOString(),
      endedAt: null,
      hasBeenNotified: false,
    });

    if (isSensitive) {
      incident.hasBeenNotified = await notify(
        incident,
        "start",
        `**Un incident pour la sonde sensible "${incidentDto.monitorFriendlyName}" (${incidentDto.monitorGroup}) a commencé à ${formatParisTime(incident.startedAt)}.** Cause : ${incidentDto.alertDetails}`,
      );
    }

    await incidentRepository.save(incident);

    tracker.track({
      eventType: "INCIDENT_STARTED",
      monitorId: incident.monitorId,
      monitorName: incident.monitorName,
      monitorGroup: incidentDto.monitorGroup,
      cause: incident.cause,
      isSensitive,
      notified: incident.hasBeenNotified,
    });
  }

  async function resolveIncident(incidentDto: incidentDtoType) {
    const ongoingIncident = await incidentRepository.findOne({
      where: {
        monitorId: Number(incidentDto.monitorID),
        endedAt: IsNull(),
      },
      order: { startedAt: "DESC" },
    });

    if (!ongoingIncident) {
      tracker.track({
        eventType: "INCIDENT_RESOLUTION_WITHOUT_ONGOING_INCIDENT",
        monitorId: Number(incidentDto.monitorID),
        monitorName: incidentDto.monitorFriendlyName,
        monitorGroup: incidentDto.monitorGroup,
      });
      return;
    }

    const endedAt = new Date().toISOString();
    await incidentRepository.update(ongoingIncident.id, {
      endedAt,
      hasBeenNotified: true,
    });

    const durationInMs =
      new Date(endedAt).getTime() -
      new Date(ongoingIncident.startedAt).getTime();
    const decision = getResolutionDecision(
      ongoingIncident,
      durationInMs,
      config.INCIDENT_FILTERS,
      config.INCIDENT_MINUTES_THRESHOLD,
    );

    const notified = decision.shouldNotify
      ? await notify(
          ongoingIncident,
          "resolution",
          `L'incident pour la sonde "${ongoingIncident.monitorName}" est maintenant résolu. Il a duré ${convertMillisecondsToReadableDuration(durationInMs)}.`,
        )
      : false;

    tracker.track({
      eventType: "INCIDENT_RESOLVED",
      monitorId: ongoingIncident.monitorId,
      monitorName: ongoingIncident.monitorName,
      durationMinutes: Math.round(durationInMs / 1000 / 60),
      notified,
      reason: decision.shouldNotify ? undefined : decision.reason,
      thresholdMinutes: decision.thresholdMinutes,
    });
  }

  async function checkAllIncidents() {
    const ongoingIncidents = await incidentRepository.find({
      where: { endedAt: IsNull(), hasBeenNotified: false },
    });
    for (const incident of ongoingIncidents) {
      const durationInMs =
        new Date().getTime() - new Date(incident.startedAt).getTime();
      const threshold = getThresholdMinutes(
        incident,
        config.INCIDENT_FILTERS,
        config.INCIDENT_MINUTES_THRESHOLD,
      );
      if (durationInMs <= threshold.minutes * 60 * 1000) {
        continue;
      }

      const hasSucceeded = await notify(
        incident,
        "start",
        `Un incident pour la sonde "${incident.monitorName}" a commencé il y a ${convertMillisecondsToReadableDuration(durationInMs)}.`,
      );
      if (hasSucceeded) {
        await incidentRepository.update(incident.id, {
          hasBeenNotified: true,
        });
        tracker.track({
          eventType: "INCIDENT_START_NOTIFIED",
          monitorId: incident.monitorId,
          monitorName: incident.monitorName,
          durationMinutes: Math.round(durationInMs / 1000 / 60),
        });
      }
    }
  }

  async function notify(
    incident: Incident,
    step: "start" | "resolution",
    message: string,
  ): Promise<boolean> {
    const hasSucceeded = await notificationService.postMessage(message);
    if (!hasSucceeded) {
      tracker.track({
        eventType: "NOTIFICATION_FAILED",
        monitorId: incident.monitorId,
        monitorName: incident.monitorName,
        step,
      });
    }
    return hasSucceeded;
  }

  function formatParisTime(date: string): string {
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(new Date(date));
  }

  function convertMillisecondsToReadableDuration(milliseconds: number): string {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours > 0) {
      return `${hours} heures et ${remainingMinutes} minute(s)`;
    } else {
      return `${remainingMinutes} minute(s)`;
    }
  }
}

const incidentService = buildIncidentService();

export { incidentService };
