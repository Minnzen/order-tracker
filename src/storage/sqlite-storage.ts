import Database from 'better-sqlite3';
import { BuilderFill, OrderFillEvent, LiquidationEvent } from '../types';
import { BaseStorage } from './base';

export class SQLiteStorage extends BaseStorage {
  private db: Database.Database;

  constructor(dbPath: string) {
    super();
    this.db = new Database(dbPath);
    this.initialize();
  }

  private initialize(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS builder_fills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        builder_code TEXT NOT NULL,
        user TEXT NOT NULL,
        asset TEXT NOT NULL,
        size REAL NOT NULL,
        price REAL NOT NULL,
        fee REAL NOT NULL,
        builder_fee REAL NOT NULL,
        side TEXT NOT NULL,
        tx_hash TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_builder_fills_builder_time 
        ON builder_fills(builder_code, timestamp);
      CREATE INDEX IF NOT EXISTS idx_builder_fills_user 
        ON builder_fills(user);
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS order_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        user TEXT NOT NULL,
        order_id TEXT NOT NULL,
        asset TEXT NOT NULL,
        side TEXT NOT NULL,
        size REAL NOT NULL,
        filled_size REAL NOT NULL,
        price REAL NOT NULL,
        avg_fill_price REAL NOT NULL,
        fee REAL NOT NULL,
        status TEXT NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_order_events_user_time 
        ON order_events(user, timestamp);
      CREATE INDEX IF NOT EXISTS idx_order_events_order_id 
        ON order_events(order_id);
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS liquidation_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        user TEXT NOT NULL,
        asset TEXT NOT NULL,
        side TEXT NOT NULL,
        liquidated_size REAL NOT NULL,
        liquidation_price REAL NOT NULL,
        mark_price REAL NOT NULL,
        loss REAL NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_liquidation_events_user_time 
        ON liquidation_events(user, timestamp);
    `);
  }

  async saveBuilderFill(fill: BuilderFill): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO builder_fills 
        (timestamp, builder_code, user, asset, size, price, fee, builder_fee, side, tx_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      fill.timestamp,
      fill.builderCode,
      fill.user,
      fill.asset,
      fill.size,
      fill.price,
      fill.fee,
      fill.builderFee,
      fill.side,
      fill.txHash || null
    );
  }

  async getBuilderFills(
    builderCode: string,
    startTime: number,
    endTime: number
  ): Promise<BuilderFill[]> {
    const stmt = this.db.prepare(`
      SELECT 
        timestamp,
        builder_code as builderCode,
        user,
        asset,
        size,
        price,
        fee,
        builder_fee as builderFee,
        side,
        tx_hash as txHash
      FROM builder_fills
      WHERE builder_code = ? AND timestamp >= ? AND timestamp <= ?
      ORDER BY timestamp DESC
    `);

    return stmt.all(builderCode, startTime, endTime) as BuilderFill[];
  }

  async saveOrderEvent(event: OrderFillEvent): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO order_events 
        (timestamp, user, order_id, asset, side, size, filled_size, price, avg_fill_price, fee, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      event.timestamp,
      event.user,
      event.orderId,
      event.asset,
      event.side,
      event.size,
      event.filledSize,
      event.price,
      event.avgFillPrice,
      event.fee,
      event.status
    );
  }

  async getOrderEvents(
    user: string,
    startTime: number,
    endTime: number
  ): Promise<OrderFillEvent[]> {
    const stmt = this.db.prepare(`
      SELECT 
        timestamp,
        user,
        order_id as orderId,
        asset,
        side,
        size,
        filled_size as filledSize,
        price,
        avg_fill_price as avgFillPrice,
        fee,
        status
      FROM order_events
      WHERE user = ? AND timestamp >= ? AND timestamp <= ?
      ORDER BY timestamp DESC
    `);

    return stmt.all(user, startTime, endTime) as OrderFillEvent[];
  }

  async saveLiquidationEvent(event: LiquidationEvent): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO liquidation_events 
        (timestamp, user, asset, side, liquidated_size, liquidation_price, mark_price, loss)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      event.timestamp,
      event.user,
      event.asset,
      event.side,
      event.liquidatedSize,
      event.liquidationPrice,
      event.markPrice,
      event.loss
    );
  }

  async getLiquidationEvents(
    user: string,
    startTime: number,
    endTime: number
  ): Promise<LiquidationEvent[]> {
    const stmt = this.db.prepare(`
      SELECT 
        timestamp,
        user,
        asset,
        side,
        liquidated_size as liquidatedSize,
        liquidation_price as liquidationPrice,
        mark_price as markPrice,
        loss
      FROM liquidation_events
      WHERE user = ? AND timestamp >= ? AND timestamp <= ?
      ORDER BY timestamp DESC
    `);

    return stmt.all(user, startTime, endTime) as LiquidationEvent[];
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

