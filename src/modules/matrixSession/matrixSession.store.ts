import { dataSource } from "../../dataSource";
import { MatrixSession } from "./matrixSession.entity";

const SESSION_ID = 1;

const matrixSessionStore = { getAccessToken, saveAccessToken };

async function getAccessToken(): Promise<string | null> {
  const session = await dataSource
    .getRepository(MatrixSession)
    .findOneBy({ id: SESSION_ID });
  return session?.accessToken ?? null;
}

async function saveAccessToken(accessToken: string): Promise<void> {
  await dataSource.getRepository(MatrixSession).upsert(
    {
      id: SESSION_ID,
      accessToken,
      createdAt: new Date().toISOString(),
    },
    ["id"],
  );
}

export { matrixSessionStore };
