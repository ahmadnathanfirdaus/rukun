import { installWorker } from "compose-typescript/pwa/worker";

const SUBSCRIPTION = "/api/push/subscription";
const send = async (method: "PUT" | "DELETE", body: object): Promise<void> => {
  // The cookie of the session goes along, as with every request of the app.
  const answer = await fetch(SUBSCRIPTION, { method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
  if (!answer.ok) throw new Error(`The subscription was not saved: ${answer.status}`);
};

/**
 * The service worker. What it stores is decided by the `pwa` option in vite.config.ts. Browsers sometimes replace a push
 * subscription while Rukun is closed; without telling the server, messages would be lost until someone opens it again.
 */
installWorker({
  push: {
    onSubscriptionChange: async ({ endpoint, keys }, old) => {
      await send("PUT", { endpoint, keys });
      if (old?.endpoint && old.endpoint !== endpoint) await send("DELETE", { endpoint: old.endpoint });
    },
  },
});
