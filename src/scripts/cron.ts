import { CronJob } from "cron";
import { dataSource } from "../dataSource";
import { incidentService } from "../modules/incident";

async function buildCron() {
  console.log("=== CRON ===");

  console.log("Initializing database...");
  await dataSource.initialize();
  console.log("Database initialized!");

  CronJob.from({
    cronTime: "* * * * *",
    onTick: incidentService.checkAllIncidents,
    start: true,
    timeZone: "Europe/Paris",
  });

  console.log("Cron jobs started");
}

buildCron().catch((error) => {
  console.error(error);
  process.exit(1);
});
