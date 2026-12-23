import { MatrixAuth, MatrixClient } from "matrix-bot-sdk";
import { config } from "../config";
import { matrixSessionStore } from "../modules/matrixSession";
import { buildMatrixSender } from "./matrixSender";

const DEVICE_NAME = "monitoring-pinger";

const matrix = buildMatrixSender({
  login: async () => {
    const client = await new MatrixAuth(config.MATRIX_SERVER_URL).passwordLogin(
      config.TCHAP_USERNAME,
      config.TCHAP_PASSWORD,
      DEVICE_NAME,
    );
    return client.accessToken;
  },
  send: (accessToken, message) =>
    new MatrixClient(config.MATRIX_SERVER_URL, accessToken).sendMessage(
      config.DEFAULT_ROOM_ID,
      { body: message, msgtype: "m.text" },
    ),
  store: matrixSessionStore,
});

export { matrix };
