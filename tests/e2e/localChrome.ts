import { chromium, test as base } from "@playwright/test";

// The browser lives for the worker, so tracing/artifact fixtures finish before
// disconnecting an explicitly supplied CDP connection. Default runs launch an
// isolated Playwright browser and never attach to the user's ordinary browser.
export const test = base.extend({
  browser: [async ({ playwright, browserName, launchOptions, headless, channel }, use) => {
    const endpoint = process.env.FE7_CDP_ENDPOINT;
    if (endpoint) {
      if (browserName !== "chromium") throw new Error("FE7_CDP_ENDPOINT requires Chromium");
      const connection = await connectIsolatedChrome(endpoint);
      try { await use(connection.browser); }
      finally { connection.disconnect(); }
    } else {
      // Keep inherited bindings out of serialized test configuration/reports.
      const env = launchOptions.env ? { ...process.env, ...launchOptions.env } : undefined;
      // Cold CI launch gets a separate bounded budget, not gameplay time.
      // Leave five seconds for fixture cleanup after a launch timeout.
      const browser = await playwright[browserName].launch({ ...launchOptions, timeout: launchOptions.timeout ?? 55_000, env, headless, channel });
      try { await use(browser); }
      finally { await browser.close(); }
    }
  }, { scope: "worker", timeout: 60_000 }]
});

interface Message {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  sessionId?: string;
}

// Stock connectOverCDP initializes every existing tab. This transport opts out
// of root auto-attach and attaches only pages explicitly created by these tests.
export async function connectIsolatedChrome(endpoint: string) {
  const socket = new WebSocket(endpoint);
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener("open", () => resolve(), { once: true });
    socket.addEventListener("error", () => reject(new Error("Chrome CDP connection failed")), { once: true });
  });
  let internalId = -1;
  const creates = new Set<number>();
  const attaching = new Map<number, Message>();
  const transport: {
    send(message: object): void;
    close(): void;
    onmessage?: (message: object) => void;
    onclose?: (reason?: string) => void;
  } = {
    send(raw) {
      const message = raw as Message;
      if (!message.sessionId && message.method === "Target.setAutoAttach") {
        queueMicrotask(() => transport.onmessage?.({ id: message.id, result: {} }));
        return;
      }
      if (!message.sessionId && message.method === "Target.createTarget") creates.add(message.id!);
      socket.send(JSON.stringify(message));
    },
    close() { socket.close(); }
  };
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data)) as Message;
    if (message.id !== undefined && creates.delete(message.id) && message.result?.targetId) {
      const id = internalId--;
      attaching.set(id, message);
      socket.send(JSON.stringify({ id, method: "Target.attachToTarget", params: { targetId: message.result.targetId, flatten: true } }));
      return;
    }
    if (message.id !== undefined && attaching.has(message.id)) {
      transport.onmessage?.(attaching.get(message.id)!);
      attaching.delete(message.id);
      return;
    }
    transport.onmessage?.(message);
  });
  socket.addEventListener("close", () => transport.onclose?.());
  const browser = await chromium.connectOverCDP(transport, { noDefaults: true, timeout: 15000 });
  return { browser, disconnect: () => socket.close() };
}
