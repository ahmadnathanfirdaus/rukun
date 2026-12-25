import type { ChatMessage } from "../../../domain/messages/message-log.ts";
import { nextVoiceKey } from "../../../domain/messages/voice-order.ts";

interface Player {
  play(): Promise<boolean>;
}
/** Goes on with the next voice message of the same person once one has ended. The framework keeps two from sounding at once. */
export class VoiceQueue {
  private readonly players = new Map<string, Player>();

  constructor(private readonly log: () => readonly ChatMessage[]) {}

  /** For as long as the player is on the page. */
  join(key: string, player: Player): () => void {
    this.players.set(key, player);
    return () => void this.players.delete(key);
  }
  ended(key: string): void {
    const next = nextVoiceKey(this.log(), key);
    // Some browsers only allow sound right after a click. The person then starts it as usual.
    if (next) void this.players.get(next)?.play();
  }
}
