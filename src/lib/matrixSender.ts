type AccessTokenStore = {
  getAccessToken: () => Promise<string | null>;
  saveAccessToken: (accessToken: string) => Promise<void>;
};

type MatrixSenderDependencies = {
  login: () => Promise<string>;
  send: (accessToken: string, message: string) => Promise<string>;
  store: AccessTokenStore;
};

// Sends messages with a stored access token, logging in only when there is no
// token yet or when the homeserver rejects it.
function buildMatrixSender({ login, send, store }: MatrixSenderDependencies) {
  let cachedAccessToken: string | null = null;

  return { sendMessage };

  async function sendMessage(message: string): Promise<string> {
    const accessToken = await getAccessToken();
    try {
      return await send(accessToken, message);
    } catch (error) {
      if (!isUnknownTokenError(error)) {
        throw toError(error);
      }
    }
    const freshAccessToken = await loginAndSave();
    try {
      return await send(freshAccessToken, message);
    } catch (error) {
      throw toError(error);
    }
  }

  async function getAccessToken(): Promise<string> {
    if (cachedAccessToken) {
      return cachedAccessToken;
    }
    cachedAccessToken = await store.getAccessToken();
    return cachedAccessToken ?? loginAndSave();
  }

  async function loginAndSave(): Promise<string> {
    let accessToken: string;
    try {
      accessToken = await login();
    } catch (error) {
      throw toError(error);
    }
    await store.saveAccessToken(accessToken);
    cachedAccessToken = accessToken;
    return accessToken;
  }
}

function isUnknownTokenError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "errcode" in error &&
    error.errcode === "M_UNKNOWN_TOKEN"
  );
}

// matrix-bot-sdk rejects with the raw IncomingMessage when the homeserver
// answers a non-2xx status without a Matrix error body (e.g. a proxy 502/429).
function toError(error: unknown): unknown {
  if (
    error &&
    typeof error === "object" &&
    !(error instanceof Error) &&
    "statusCode" in error
  ) {
    return new Error(`Matrix request failed with HTTP ${error.statusCode}`);
  }
  return error;
}

export { buildMatrixSender };
