import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMatrixSender } from "./matrixSender";

function buildFakes({
  storedToken = null as string | null,
  loginTokens = ["fresh-token"],
  sendResults = [] as Array<string | unknown>,
} = {}) {
  const calls = {
    logins: 0,
    sends: [] as Array<{ accessToken: string; message: string }>,
    saved: [] as string[],
    storeReads: 0,
  };
  let currentToken = storedToken;
  const sender = buildMatrixSender({
    login: async () => {
      const token = loginTokens[calls.logins];
      calls.logins++;
      return token;
    },
    send: async (accessToken, message) => {
      const result = sendResults[calls.sends.length] ?? "event-id";
      calls.sends.push({ accessToken, message });
      if (typeof result !== "string") {
        throw result;
      }
      return result;
    },
    store: {
      getAccessToken: async () => {
        calls.storeReads++;
        return currentToken;
      },
      saveAccessToken: async (accessToken) => {
        calls.saved.push(accessToken);
        currentToken = accessToken;
      },
    },
  });
  return { sender, calls };
}

const unknownTokenError = Object.assign(new Error("Unknown token"), {
  errcode: "M_UNKNOWN_TOKEN",
  statusCode: 401,
});

describe("buildMatrixSender", () => {
  it("logs in and stores the token when none is stored", async () => {
    const { sender, calls } = buildFakes();

    const eventId = await sender.sendMessage("hello");

    assert.equal(eventId, "event-id");
    assert.equal(calls.logins, 1);
    assert.deepEqual(calls.saved, ["fresh-token"]);
    assert.deepEqual(calls.sends, [
      { accessToken: "fresh-token", message: "hello" },
    ]);
  });

  it("reuses the stored token without logging in", async () => {
    const { sender, calls } = buildFakes({ storedToken: "stored-token" });

    await sender.sendMessage("hello");

    assert.equal(calls.logins, 0);
    assert.deepEqual(calls.saved, []);
    assert.equal(calls.sends[0].accessToken, "stored-token");
  });

  it("reads the store only once per process", async () => {
    const { sender, calls } = buildFakes({ storedToken: "stored-token" });

    await sender.sendMessage("one");
    await sender.sendMessage("two");

    assert.equal(calls.storeReads, 1);
    assert.equal(calls.sends[1].accessToken, "stored-token");
  });

  it("logs in again and retries once when the token is rejected", async () => {
    const { sender, calls } = buildFakes({
      storedToken: "expired-token",
      sendResults: [unknownTokenError, "event-id"],
    });

    const eventId = await sender.sendMessage("hello");

    assert.equal(eventId, "event-id");
    assert.equal(calls.logins, 1);
    assert.deepEqual(calls.saved, ["fresh-token"]);
    assert.deepEqual(
      calls.sends.map(({ accessToken }) => accessToken),
      ["expired-token", "fresh-token"],
    );
  });

  it("keeps the fresh token for the next messages", async () => {
    const { sender, calls } = buildFakes({
      storedToken: "expired-token",
      sendResults: [unknownTokenError, "event-id", "event-id"],
    });

    await sender.sendMessage("one");
    await sender.sendMessage("two");

    assert.equal(calls.logins, 1);
    assert.equal(calls.sends[2].accessToken, "fresh-token");
  });

  it("does not retry more than once when the fresh token is rejected too", async () => {
    const { sender, calls } = buildFakes({
      storedToken: "expired-token",
      sendResults: [unknownTokenError, unknownTokenError],
    });

    await assert.rejects(sender.sendMessage("hello"), unknownTokenError);
    assert.equal(calls.logins, 1);
    assert.equal(calls.sends.length, 2);
  });

  it("does not log in again on other errors", async () => {
    const serverError = Object.assign(new Error("Too many requests"), {
      errcode: "M_LIMIT_EXCEEDED",
      statusCode: 429,
    });
    const { sender, calls } = buildFakes({
      storedToken: "stored-token",
      sendResults: [serverError],
    });

    await assert.rejects(sender.sendMessage("hello"), serverError);
    assert.equal(calls.logins, 0);
    assert.equal(calls.sends.length, 1);
  });

  it("turns a raw HTTP response into a readable error", async () => {
    const { sender } = buildFakes({
      storedToken: "stored-token",
      sendResults: [{ statusCode: 502 }],
    });

    await assert.rejects(sender.sendMessage("hello"), {
      message: "Matrix request failed with HTTP 502",
    });
  });
});
