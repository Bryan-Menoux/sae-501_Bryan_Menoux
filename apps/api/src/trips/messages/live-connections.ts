import type { WebSocket } from '@fastify/websocket';

type LiveConnection = {
  tripId: string;
  userId: string;
  socket: WebSocket;
  isAllowed: () => Promise<boolean>;
};

const checkIntervalMs = 30 * 1000;

export class LiveConnections {
  private readonly connections = new Set<LiveConnection>();
  private readonly unanswered = new WeakSet<LiveConnection>();
  private readonly timer = setInterval(() => this.checkAll(), checkIntervalMs).unref();

  add(connection: LiveConnection): void {
    this.connections.add(connection);
    connection.socket.on('pong', () => this.unanswered.delete(connection));
    connection.socket.on('close', () => this.connections.delete(connection));
  }

  send(tripId: string, userId: string, event: object): void {
    const data = JSON.stringify(event);
    for (const connection of this.connections) {
      if (connection.tripId === tripId && connection.userId === userId) {
        connection.socket.send(data);
      }
    }
  }

  stopChecking(): void {
    clearInterval(this.timer);
  }

  private checkAll(): void {
    for (const connection of this.connections) {
      void this.check(connection);
    }
  }

  private async check(connection: LiveConnection): Promise<void> {
    if (this.unanswered.has(connection) || !(await connection.isAllowed().catch(() => false))) {
      connection.socket.terminate();
      return;
    }
    this.unanswered.add(connection);
    connection.socket.ping();
  }
}
