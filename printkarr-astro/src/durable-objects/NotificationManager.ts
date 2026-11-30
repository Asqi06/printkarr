import { DurableObject } from 'cloudflare:workers';

export interface NotificationMessage {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  createdAt: string;
  read: boolean;
}

export class NotificationManager extends DurableObject {
  private connections: Map<string, WebSocket> = new Map();

  constructor(ctx: DurableObjectState, env: any) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // WebSocket upgrade for real-time notifications
    if (url.pathname === '/ws' && request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      await this.handleWebSocket(server, url.searchParams.get('userId') || 'anonymous');

      return new Response(null, { status: 101, webSocket: client });
    }

    // REST API for sending notifications
    if (request.method === 'POST' && url.pathname === '/notify') {
      const body = await request.json();
      await this.sendNotification(body.userId, body);
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Not Found', { status: 404 });
  }

  private async handleWebSocket(ws: WebSocket, userId: string): Promise<void> {
    ws.accept();
    this.connections.set(userId, ws);

    ws.addEventListener('close', () => {
      this.connections.delete(userId);
    });

    ws.addEventListener('error', () => {
      this.connections.delete(userId);
    });
  }

  async sendNotification(userId: string, notification: Omit<NotificationMessage, 'id' | 'createdAt' | 'read'>): Promise<void> {
    const fullNotification: NotificationMessage = {
      ...notification,
      id: `NOT-${crypto.randomUUID().slice(0, 12)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };

    // Store in KV or D1 for persistence
    // For now, just send via WebSocket if connected
    const ws = this.connections.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(fullNotification));
    }
  }

  async broadcast(notification: Omit<NotificationMessage, 'id' | 'createdAt' | 'read' | 'userId'>): Promise<void> {
    const message = JSON.stringify({
      ...notification,
      id: `NOT-${crypto.randomUUID().slice(0, 12)}`,
      createdAt: new Date().toISOString(),
      read: false,
    });

    for (const [, ws] of this.connections) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    }
  }
}