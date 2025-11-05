import { IStorage } from '../types';

export abstract class BaseStorage implements IStorage {
  abstract saveBuilderFill(fill: any): Promise<void>;
  abstract getBuilderFills(builderCode: string, startTime: number, endTime: number): Promise<any[]>;
  abstract saveOrderEvent(event: any): Promise<void>;
  abstract getOrderEvents(user: string, startTime: number, endTime: number): Promise<any[]>;
  abstract saveLiquidationEvent(event: any): Promise<void>;
  abstract getLiquidationEvents(user: string, startTime: number, endTime: number): Promise<any[]>;
  abstract close(): Promise<void>;
}

