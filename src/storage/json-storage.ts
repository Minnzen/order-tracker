import fs from 'fs/promises';
import path from 'path';
import { BuilderFill, OrderFillEvent, LiquidationEvent } from '../types';
import { BaseStorage } from './base';

export class JSONStorage extends BaseStorage {
  private dataDir: string;
  private builderFillsPath: string;
  private orderEventsPath: string;
  private liquidationEventsPath: string;

  constructor(dataDir: string) {
    super();
    this.dataDir = dataDir;
    this.builderFillsPath = path.join(dataDir, 'builder-fills.json');
    this.orderEventsPath = path.join(dataDir, 'order-events.json');
    this.liquidationEventsPath = path.join(dataDir, 'liquidation-events.json');
  }

  async initialize(): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
    await this.ensureFile(this.builderFillsPath, []);
    await this.ensureFile(this.orderEventsPath, []);
    await this.ensureFile(this.liquidationEventsPath, []);
  }

  private async ensureFile(filePath: string, defaultData: any): Promise<void> {
    try {
      await fs.access(filePath);
    } catch {
      await fs.writeFile(filePath, JSON.stringify(defaultData, null, 2));
    }
  }

  private async readJSON<T>(filePath: string): Promise<T[]> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error(`Failed to read file: ${filePath}`, error);
      return [];
    }
  }

  private async writeJSON<T>(filePath: string, data: T[]): Promise<void> {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  }

  async saveBuilderFill(fill: BuilderFill): Promise<void> {
    const fills = await this.readJSON<BuilderFill>(this.builderFillsPath);
    fills.push(fill);
    await this.writeJSON(this.builderFillsPath, fills);
  }

  async getBuilderFills(
    builderCode: string,
    startTime: number,
    endTime: number
  ): Promise<BuilderFill[]> {
    const fills = await this.readJSON<BuilderFill>(this.builderFillsPath);
    return fills.filter(
      (fill) =>
        fill.builderCode === builderCode &&
        fill.timestamp >= startTime &&
        fill.timestamp <= endTime
    );
  }

  async saveOrderEvent(event: OrderFillEvent): Promise<void> {
    const events = await this.readJSON<OrderFillEvent>(this.orderEventsPath);
    events.push(event);
    await this.writeJSON(this.orderEventsPath, events);
  }

  async getOrderEvents(
    user: string,
    startTime: number,
    endTime: number
  ): Promise<OrderFillEvent[]> {
    const events = await this.readJSON<OrderFillEvent>(this.orderEventsPath);
    return events.filter(
      (event) =>
        event.user === user &&
        event.timestamp >= startTime &&
        event.timestamp <= endTime
    );
  }

  async saveLiquidationEvent(event: LiquidationEvent): Promise<void> {
    const events = await this.readJSON<LiquidationEvent>(this.liquidationEventsPath);
    events.push(event);
    await this.writeJSON(this.liquidationEventsPath, events);
  }

  async getLiquidationEvents(
    user: string,
    startTime: number,
    endTime: number
  ): Promise<LiquidationEvent[]> {
    const events = await this.readJSON<LiquidationEvent>(this.liquidationEventsPath);
    return events.filter(
      (event) =>
        event.user === user &&
        event.timestamp >= startTime &&
        event.timestamp <= endTime
    );
  }

  async close(): Promise<void> {}
}

