import WebSocket from 'ws';
import { WSSubscription } from '../types';

export class HydromancerWebSocket {
  private ws: WebSocket | null = null;
  private wsUrl: string;
  private apiToken: string;
  private reconnectInterval: number;
  private pingInterval: number;
  private isRunning: boolean = false;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pingTimer: NodeJS.Timeout | null = null;
  private messageHandler: ((data: any) => void) | null = null;

  constructor(
    wsUrl: string,
    apiToken: string,
    reconnectInterval: number = 5000,
    pingInterval: number = 30000
  ) {
    this.wsUrl = wsUrl;
    this.apiToken = apiToken;
    this.reconnectInterval = reconnectInterval;
    this.pingInterval = pingInterval;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const wsUrlWithToken = `${this.wsUrl}?token=${this.apiToken}`;
      console.log(`🔌 Connecting to WebSocket: ${this.wsUrl}`);
      
      this.ws = new WebSocket(wsUrlWithToken);

      this.ws.on('open', () => {
        console.log('✅ WebSocket connected');
        this.isRunning = true;
        this.startPing();
        resolve();
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        this.handleMessage(data);
      });

      this.ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error.message);
        reject(error);
      });

      this.ws.on('close', () => {
        console.log('🔌 WebSocket connection closed');
        this.stopPing();
        
        if (this.isRunning) {
          console.log(`⏱️  Reconnecting in ${this.reconnectInterval / 1000} seconds...`);
          this.scheduleReconnect();
        }
      });
    });
  }

  subscribe(subscription: WSSubscription): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('❌ WebSocket not connected, cannot subscribe');
      return;
    }

    const message = {
      method: 'subscribe',
      subscription,
    };

    this.ws.send(JSON.stringify(message));
    console.log(`📡 Subscribed:`, subscription);
  }

  onMessage(handler: (data: any) => void): void {
    this.messageHandler = handler;
  }

  private handleMessage(data: WebSocket.Data): void {
    try {
      const message = JSON.parse(data.toString());
      
      if (message.pong) {
        return;
      }

      if (this.messageHandler) {
        this.messageHandler(message);
      }
    } catch (error) {
      console.error('❌ Failed to parse message:', error);
    }
  }

  private startPing(): void {
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ ping: Date.now() }));
      }
    }, this.pingInterval);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectTimer = setTimeout(async () => {
      if (this.isRunning) {
        try {
          await this.connect();
        } catch (error) {
          console.error('Reconnection failed:', error);
        }
      }
    }, this.reconnectInterval);
  }

  close(): void {
    console.log('🛑 Closing WebSocket connection');
    this.isRunning = false;
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.stopPing();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

