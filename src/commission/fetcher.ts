import axios from 'axios';
import { BuilderFill } from '../types';

export class BuilderFillsFetcher {
  private apiUrl: string;
  private apiToken: string;

  constructor(apiUrl: string, apiToken: string) {
    this.apiUrl = apiUrl;
    this.apiToken = apiToken;
  }

  async fetchBuilderFills(
    builderCode: string,
    startTime: number,
    endTime: number
  ): Promise<BuilderFill[]> {
    try {
      console.log('🔍 Fetching data:', {
        type: 'builderFillsByTime',
        builder: builderCode,
        startTime,
        endTime,
      });
      const response = await axios.post(
        `${this.apiUrl}/info`,
        {
          type: 'builderFillsByTime',
          builder: builderCode,
          startTime,
          endTime,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return this.transformAPIResponse(response.data, builderCode);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('API request failed:', error.message);
        if (error.response) {
          console.error('Response status:', error.response.status);
          console.error('Response data:', error.response.data);
        }
      }
      throw new Error(`Failed to fetch Builder Fills data: ${error}`);
    }
  }

  private transformAPIResponse(data: any, builderCode: string): BuilderFill[] {
    if (!Array.isArray(data)) {
      console.warn('⚠️  Invalid response format, expected array');
      return [];
    }

    return data.map((item) => ({
      timestamp: item.time,
      builderCode,
      user: item.user,
      asset: item.coin,
      size: parseFloat(item.sz),
      price: parseFloat(item.px),
      fee: parseFloat(item.fee),
      builderFee: parseFloat(item.builderFee || '0'),
      side: item.side === 'B' ? 'buy' : 'sell',
      txHash: item.hash,
    }));
  }

  // Generate mock data for testing
  generateMockData(
    builderCode: string,
    startTime: number,
    endTime: number,
    count: number = 10
  ): BuilderFill[] {
    console.log('⚠️  Using mock data (test mode)');
    
    const fills: BuilderFill[] = [];
    const assets = ['BTC-PERP', 'ETH-PERP', 'SOL-PERP'];
    const users = [
      '0x1234567890123456789012345678901234567890',
      '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
      '0x9876543210987654321098765432109876543210',
    ];

    const timeRange = endTime - startTime;
    
    for (let i = 0; i < count; i++) {
      const timestamp = startTime + Math.random() * timeRange;
      const asset = assets[Math.floor(Math.random() * assets.length)];
      const user = users[Math.floor(Math.random() * users.length)];
      const size = Math.random() * 10 + 0.1;
      const price = Math.random() * 50000 + 20000;
      const fee = size * price * 0.001;
      const builderFee = fee * 0.2;

      fills.push({
        timestamp,
        builderCode,
        user,
        asset,
        size,
        price,
        fee,
        builderFee,
        side: Math.random() > 0.5 ? 'buy' : 'sell',
      });
    }

    return fills.sort((a, b) => a.timestamp - b.timestamp);
  }
}

