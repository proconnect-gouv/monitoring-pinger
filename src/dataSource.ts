import { DataSource } from "typeorm";
import { config } from "./config";

import { Incident } from "./modules/incident/incident.entity";
import { MatrixSession } from "./modules/matrixSession/matrixSession.entity";

const dataSource = new DataSource({
  type: "postgres",
  host: config.DATABASE_HOST,
  port: config.DATABASE_PORT,
  username: config.DATABASE_USER,
  password: config.DATABASE_PASSWORD,
  database: config.DATABASE_NAME,
  logging: ["warn", "error"],
  connectTimeoutMS: 20000,
  entities: [Incident, MatrixSession],
  subscribers: [],
  migrations: ["**/migrations/*.js"],
});

export { dataSource };
