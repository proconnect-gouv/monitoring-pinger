import { incidentDtoType } from "./incident.dto";
import { incidentService } from "./incident.service";

const incidentController = {
  upsertIncident,
};

async function upsertIncident(params: { query: incidentDtoType }) {
  return incidentService.upsertIncident(params.query);
}

export { incidentController };
