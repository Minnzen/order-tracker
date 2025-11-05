#!/usr/bin/env node

import { Command } from 'commander';
import { getConfig } from './config';
import { createStorage } from './storage';
import { HydromancerWebSocket } from './monitor/websocket-client';
import { EventHandler } from './monitor/event-handler';
import { WSSubscription } from './types';

const program = new Command();

program
  .name('monitor')
  .description('Order monitoring service')
  .option('-u, --user <address>', 'Monitor specific user')
  .option('--storage <type>', 'Storage type (json|sqlite)', 'json')
  .option('--no-save', 'Do not save data')
  .parse(process.argv);

const options = program.opts();

async function main() {
  try {
    console.log('🚀 Starting monitoring service...\n');

    const config = getConfig();

    if (!config.hydromancer.apiToken) {
      console.error('❌ API Token not configured');
      console.error('   Create .env.local file and set:');
      console.error('   HYDROMANCER_API_TOKEN=sk_xxx');
      process.exit(1);
    }

    let storage = null;
    if (options.save) {
      const storageType = options.storage as 'json' | 'sqlite';
      const storageConfig = config.storage[storageType];
      storage = await createStorage(storageType, storageConfig);
      console.log(`💾 Storage: ${storageType}`);
    } else {
      console.log('💾 Data will not be saved');
    }

    const eventHandler = new EventHandler(storage || undefined);
    const wsClient = new HydromancerWebSocket(
      config.hydromancer.wsUrl,
      config.hydromancer.apiToken,
      config.monitor.reconnectInterval,
      config.monitor.pingInterval
    );

    wsClient.onMessage(async (message) => {
      await eventHandler.handleMessage(message);
    });

    await wsClient.connect();

    const subscriptions: WSSubscription[] = [];

    if (options.user) {
      console.log(`\n👤 Monitoring user: ${options.user}`);
      subscriptions.push({ type: 'userOrderUpdates', user: options.user });
    } else {
      console.log('\n📡 Monitoring builder fills and liquidations');
      subscriptions.push({
        type: 'builderFills',
        builder: config.builder.code,
        aggregateByTime: true
      });
      subscriptions.push({ type: 'liquidationFills' });
    }

    for (const subscription of subscriptions) {
      wsClient.subscribe(subscription);
    }

    console.log('\n✅ Service started');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💡 Press Ctrl+C to stop');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n⏳ Waiting for events...\n');

    process.on('SIGINT', async () => {
      console.log('\n\n🛑 Shutting down...');
      wsClient.close();
      if (storage) await storage.close();
      console.log('👋 Stopped');
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\n\n🛑 Shutting down...');
      wsClient.close();
      if (storage) await storage.close();
      console.log('👋 Stopped');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Error occurred:', error);
    process.exit(1);
  }
}

main();

