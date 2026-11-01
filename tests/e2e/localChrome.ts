import { chromium } from "@playwright/test";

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
