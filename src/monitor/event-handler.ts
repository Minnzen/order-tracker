import dayjs from 'dayjs';
import { OrderFillEvent, LiquidationEvent, BuilderFill } from '../types';
import { IStorage } from '../types';

export class EventHandler {
  private storage: IStorage | null = null;

  constructor(storage?: IStorage) {
    this.storage = storage || null;
  }

  async handleMessage(message: any): Promise<void> {
    const { type, fills } = message;

    if (!type) {
      if (message.result === 'subscribed') {
        console.log('✅ Subscription confirmed');
      }
      return;
    }

    switch (type) {
      case 'connected':
        console.log('✅ Connected');
        break;
      case 'builderFills':
        if (fills && Array.isArray(fills)) {
          for (const [address, fillData] of fills) {
            await this.handleBuilderFill(address, fillData);
          }
        }
        break;
      case 'liquidationFills':
        if (fills && Array.isArray(fills)) {
          for (const [address, fillData] of fills) {
            await this.handleLiquidation(address, fillData);
          }
        }
        break;
      case 'userOrderUpdates':
        if (fills && Array.isArray(fills)) {
          for (const [address, orderData] of fills) {
            await this.handleOrderUpdate(address, orderData);
          }
        }
        break;
      case 'error':
        console.error('❌ Error:', message.message);
        break;
      default:
        console.log('📨 Other message:', type);
    }
  }

  private async handleBuilderFill(address: string, data: any): Promise<void> {
    const fill: BuilderFill = {
      timestamp: data.time || Date.now(),
      builderCode: data.builder || '',
      user: address,
      asset: data.coin || '',
      size: parseFloat(data.sz || 0),
      price: parseFloat(data.px || 0),
      fee: parseFloat(data.fee || 0),
      builderFee: parseFloat(data.builderFee || 0),
      side: data.side === 'B' ? 'buy' : 'sell',
      txHash: data.hash,
    };

    await this.onBuilderFill(fill);
  }

  private async handleOrderUpdate(address: string, data: any): Promise<void> {
    const event: OrderFillEvent = {
      timestamp: data.time || Date.now(),
      user: address,
      orderId: data.oid?.toString() || '',
      asset: data.coin || '',
      side: data.side === 'B' ? 'buy' : 'sell',
      size: parseFloat(data.sz || 0),
      filledSize: parseFloat(data.sz || 0),
      price: parseFloat(data.px || 0),
      avgFillPrice: parseFloat(data.px || 0),
      fee: parseFloat(data.fee || 0),
      status: 'filled',
    };

    await this.onOrderFilled(event);
  }

  private async handleLiquidation(address: string, data: any): Promise<void> {
    const liq = data.liquidation || {};
    const event: LiquidationEvent = {
      timestamp: data.time || Date.now(),
      user: liq.liquidatedUser || address,
      asset: data.coin || '',
      side: data.dir?.includes('Long') ? 'long' : 'short',
      liquidatedSize: parseFloat(data.sz || 0),
      liquidationPrice: parseFloat(data.px || 0),
      markPrice: parseFloat(liq.markPx || data.px || 0),
      loss: Math.abs(parseFloat(data.closedPnl || 0)),
    };

    await this.onLiquidation(event);
  }

  private async onBuilderFill(fill: BuilderFill): Promise<void> {
    const time = dayjs(fill.timestamp).format('YYYY-MM-DD HH:mm:ss');
    
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💰 Builder Fill');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`⏰ Time:       ${time}`);
    console.log(`👤 User:       ${this.shortenAddress(fill.user)}`);
    console.log(`💱 Asset:      ${fill.asset}`);
    console.log(`📈 Side:       ${fill.side === 'buy' ? 'BUY 🟢' : 'SELL 🔴'}`);
    console.log(`📊 Size:       ${fill.size}`);
    console.log(`💰 Price:      $${this.formatNumber(fill.price)}`);
    console.log(`💵 Value:      $${this.formatNumber(fill.size * fill.price)}`);
    console.log(`💸 Fee:        $${this.formatNumber(fill.fee)}`);
    console.log(`🎁 Builder:    $${this.formatNumber(fill.builderFee)}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');

    // TODO: Push notification
    // await this.pushNotification(fill);

    if (this.storage) {
      try {
        await this.storage.saveBuilderFill(fill);
      } catch (error) {
        console.error('❌ Save failed:', error);
      }
    }
  }

  private async onOrderFilled(event: OrderFillEvent): Promise<void> {
    const time = dayjs(event.timestamp).format('YYYY-MM-DD HH:mm:ss');
    
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎉 Order Filled');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`⏰ Time:       ${time}`);
    console.log(`👤 User:       ${this.shortenAddress(event.user)}`);
    console.log(`📋 Order ID:   ${event.orderId}`);
    console.log(`💱 Asset:      ${event.asset}`);
    console.log(`📈 Side:       ${event.side === 'buy' ? 'BUY 🟢' : 'SELL 🔴'}`);
    console.log(`📊 Size:       ${event.filledSize}/${event.size}`);
    console.log(`💰 Price:      $${this.formatNumber(event.avgFillPrice)}`);
    console.log(`💵 Value:      $${this.formatNumber(event.filledSize * event.avgFillPrice)}`);
    console.log(`💸 Fee:        $${this.formatNumber(event.fee)}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');

    // TODO: Push notification
    // await this.pushNotification(event);

    if (this.storage) {
      try {
        await this.storage.saveOrderEvent(event);
      } catch (error) {
        console.error('❌ Save failed:', error);
      }
    }
  }

  private async onLiquidation(event: LiquidationEvent): Promise<void> {
    const time = dayjs(event.timestamp).format('YYYY-MM-DD HH:mm:ss');
    
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('⚠️  Liquidation Event');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`⏰ Time:       ${time}`);
    console.log(`👤 User:       ${this.shortenAddress(event.user)}`);
    console.log(`💱 Asset:      ${event.asset}`);
    console.log(`📈 Side:       ${event.side === 'long' ? 'LONG 🟢' : 'SHORT 🔴'}`);
    console.log(`📊 Size:       ${event.liquidatedSize}`);
    console.log(`💰 Liq Price:  $${this.formatNumber(event.liquidationPrice)}`);
    console.log(`📍 Mark Price: $${this.formatNumber(event.markPrice)}`);
    console.log(`💸 Loss:       $${this.formatNumber(event.loss)}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');

    // TODO: Push notification (high priority)
    // await this.pushNotification(event);

    if (this.storage) {
      try {
        await this.storage.saveLiquidationEvent(event);
      } catch (error) {
        console.error('❌ Save failed:', error);
      }
    }
  }

  // TODO: Implement push notification (Telegram, Webhook, etc.)
  // private async pushNotification(event: any): Promise<void> {}

  private formatNumber(num: number): string {
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  private shortenAddress(address: string): string {
    if (address.length <= 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }
}


