export interface Config {
  hydromancer: {
    restApiUrl: string;
    wsUrl: string;
    apiToken: string;
  };
  builder: {
    code: string;
    name: string;
  };
  storage: {
    default: 'json' | 'sqlite';
    sqlite: {
      path: string;
    };
    json: {
      path: string;
    };
  };
  output: {
    path: string;
  };
  monitor: {
    reconnectInterval: number;
    pingInterval: number;
  };
}

// Builder fill data

export interface BuilderFill {
  timestamp: number;
  builderCode: string;
  user: string;
  asset: string;
  size: number;
  price: number;
  fee: number;
  builderFee: number;
  side: 'buy' | 'sell';
  txHash?: string;
}

export interface UserCommissionStats {
  address: string;
  trades: number;
  volume: number;
  fee: number;
  builderFee: number;
}

export interface CommissionReport {
  builderCode: string;
  period: {
    start: string;
    end: string;
  };
  summary: {
    totalVolume: number;
    totalFee: number;
    totalBuilderFee: number;
    totalTrades: number;
    uniqueUsers: number;
  };
  users: UserCommissionStats[];
  generatedAt: string;
}

// Order fill event

export interface OrderFillEvent {
  timestamp: number;
  user: string;
  orderId: string;
  asset: string;
  side: 'buy' | 'sell';
  size: number;
  filledSize: number;
  price: number;
  avgFillPrice: number;
  fee: number;
  status: 'filled' | 'partial_filled';
}

// Liquidation event

export interface LiquidationEvent {
  timestamp: number;
  user: string;
  asset: string;
  side: 'long' | 'short';
  liquidatedSize: number;
  liquidationPrice: number;
  markPrice: number;
  loss: number;
}

export interface WSSubscription {
  type: 'builderFills' | 'userOrderUpdates' | 'liquidationFills';
  builder?: string;
  user?: string;
  aggregateByTime?: boolean;
}

export interface WSMessage {
  channel: string;
  data: any;
}

export interface IStorage {
  saveBuilderFill(fill: BuilderFill): Promise<void>;
  getBuilderFills(builderCode: string, startTime: number, endTime: number): Promise<BuilderFill[]>;
  saveOrderEvent(event: OrderFillEvent): Promise<void>;
  getOrderEvents(user: string, startTime: number, endTime: number): Promise<OrderFillEvent[]>;
  saveLiquidationEvent(event: LiquidationEvent): Promise<void>;
  getLiquidationEvents(user: string, startTime: number, endTime: number): Promise<LiquidationEvent[]>;
  close(): Promise<void>;
}

export interface CommissionOptions {
  builder: string;
  start: string;
  end: string;
  storage: 'json' | 'sqlite';
  export?: 'json' | 'csv';
  output?: string;
}

export interface MonitorOptions {
  user?: string;
  storage?: 'json' | 'sqlite';
}

