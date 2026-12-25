import type { ServerWebSocket, WebSocketHandler } from "bun";
import type { ClientEvent, ServerEvent } from "rukun-contract";

export interface SocketData {
  userId: number;
  /** The tab said that it is in the background. */
  isHidden?: boolean;
}
type Socket = ServerWebSocket<SocketData>;
type TypingEvent = Extract<ClientEvent, { type: "message.typing" }>;

export interface RealtimeHub {
  /** Delivers to every open tab of these people. */
  send(userIds: Iterable<number>, event: ServerEvent): void;
  isConnected(userId: number): boolean;
  /** Whether at least one open tab is in front. A tab counts as such until it says otherwise. */
  isWatching(userId: number): boolean;
  /** Closes every tab of this person, e.g. after signing out. Tabs with a valid session reconnect by themselves. */
  disconnect(userId: number): void;
  /** Runs when someone opens their first tab or closes their last one. */
  onPresence(listener: (userId: number, isOnline: boolean) => void): void;
  onClientEvent(listener: (userId: number, event: TypingEvent) => void): void;
  readonly handler: WebSocketHandler<SocketData>;
}

export const createRealtimeHub = (): RealtimeHub => {
  const sockets = new Map<number, Set<Socket>>();
  const presence: ((userId: number, isOnline: boolean) => void)[] = [];
  const incoming: ((userId: number, event: TypingEvent) => void)[] = [];

  return {
    send(userIds, event) {
      const text = JSON.stringify(event);
      for (const id of new Set(userIds)) for (const socket of sockets.get(id) ?? []) socket.send(text);
    },
    isConnected: (userId) => sockets.has(userId),
    isWatching: (userId) => [...(sockets.get(userId) ?? [])].some((socket) => !socket.data.isHidden),
    disconnect(userId) {
      for (const socket of [...(sockets.get(userId) ?? [])]) socket.close(4001, "session ended");
    },
    onPresence: (listener) => void presence.push(listener),
    onClientEvent: (listener) => void incoming.push(listener),
    handler: {
      maxPayloadLength: 4096,
      // A phone that lost its connection never says goodbye. Until then it would count as an open tab.
      idleTimeout: 60,
      open(socket) {
        const { userId } = socket.data;
        const open = sockets.get(userId);
        if (open) return void open.add(socket);
        sockets.set(userId, new Set([socket]));
        for (const listener of presence) listener(userId, true);
      },
      message(socket, data) {
        let event: ClientEvent;
        try {
          event = JSON.parse(String(data));
        } catch {
          return;
        }
        if (event?.type === "visibility" && typeof event.isVisible === "boolean") socket.data.isHidden = !event.isVisible;
        if (event?.type === "message.typing" && Number.isSafeInteger(event.conversationId)) {
          for (const listener of incoming) listener(socket.data.userId, event);
        }
      },
      close(socket) {
        const { userId } = socket.data;
        const open = sockets.get(userId);
        open?.delete(socket);
        if (open?.size) return;
        sockets.delete(userId);
        for (const listener of presence) listener(userId, false);
      },
    },
  };
};
