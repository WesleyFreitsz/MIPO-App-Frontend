import type { Socket } from "socket.io-client";

type Listener = (...args: unknown[]) => void;
type Acknowledge = (event: string, payload: Record<string, unknown>) => Promise<unknown>;

const CONNECT_DELAY_MS = 150;

class DemoSocket {
  connected = false;
  active = true;
  private listeners = new Map<string, Set<Listener>>();
  readonly volatile = { emit: () => this };

  constructor(private acknowledge: Acknowledge) {
    this.connect();
  }

  connect() {
    setTimeout(() => {
      this.connected = true;
      this.deliver("connect");
    }, CONNECT_DELAY_MS);
    return this;
  }

  disconnect() {
    this.connected = false;
    return this;
  }

  on(event: string, listener: Listener) {
    this.listeners.set(event, (this.listeners.get(event) ?? new Set()).add(listener));
    return this;
  }

  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener);
    return this;
  }

  removeAllListeners() {
    this.listeners.clear();
    return this;
  }

  emit(event: string, payload: Record<string, unknown> = {}) {
    void this.acknowledge(event, payload);
    return this;
  }

  emitWithAck(event: string, payload: Record<string, unknown>) {
    return this.acknowledge(event, payload);
  }

  timeout() {
    return this;
  }

  deliver(event: string, payload?: unknown) {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }
}

export type Namespace = "/" | "/chats";

export function createDemoSockets(acknowledge: Acknowledge) {
  const open: Record<Namespace, DemoSocket | null> = { "/": null, "/chats": null };
  return {
    factory: (url: string): Socket => {
      const namespace: Namespace = url.endsWith("/chats") ? "/chats" : "/";
      const socket = new DemoSocket(acknowledge);
      open[namespace] = socket;
      return socket as unknown as Socket;
    },
    broadcast: (namespace: Namespace, event: string, payload?: unknown) => {
      if (open[namespace]?.connected) open[namespace].deliver(event, payload);
    },
  };
}
