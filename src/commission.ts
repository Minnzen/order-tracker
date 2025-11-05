#!/usr/bin/env node

import { Command } from 'commander';
import dayjs from 'dayjs';
import fs from 'fs/promises';
import { getConfig } from './config';
import { createStorage } from './storage';
import { BuilderFillsFetcher } from './commission/fetcher';
import { CommissionAnalyzer } from './commission/analyzer';

const program = new Command();

program
  .name('commission')
  .description('Builder fee statistics tool')
  .option('-b, --builder <address>', 'Builder address')
  .option('-s, --start <date>', 'Start time (YYYY-MM-DD or YYYY-MM-DD HH:mm:ss), defaults to last 7 days')
  .option('-e, --end <date>', 'End time (YYYY-MM-DD or YYYY-MM-DD HH:mm:ss), defaults to now')
  .option('--storage <type>', 'Storage type (json|sqlite)', 'json')
  .option('--export <format>', 'Export format (json|csv)')
  .option('-o, --output <file>', 'Output file path')
  .option('--mock', 'Use mock data for testing')
  .parse(process.argv);

const options = program.opts();

async function main() {
  try {
    console.log('🚀 Starting builder fee statistics...\n');

    const config = getConfig();
    const builderCode = options.builder || config.builder.code;
    console.log(`📍 Builder: ${builderCode}`);

    let startTime = parseTime(options.start);
    let endTime = parseTime(options.end);
    
    if (!endTime) {
      endTime = Date.now();
    }
    
    if (!startTime) {
      startTime = endTime - 7 * 24 * 60 * 60 * 1000;
    }

    if (startTime >= endTime) {
      console.error('❌ Start time must be earlier than end time');
      process.exit(1);
    }

    console.log(`📅 Time range: ${dayjs(startTime).format('YYYY-MM-DD HH:mm')} ~ ${dayjs(endTime).format('YYYY-MM-DD HH:mm')}`);
    console.log(`📅 Duration: ${((endTime - startTime) / (24 * 60 * 60 * 1000)).toFixed(1)} days`);
    console.log('');

    const storageType = options.storage as 'json' | 'sqlite';
    const storageConfig = config.storage[storageType];
    const storage = await createStorage(storageType, storageConfig);
    console.log(`💾 Storage: ${storageType}`);
    console.log('');

    if (!config.hydromancer.apiToken && !options.mock) {
      console.error('❌ API Token not configured');
      console.error('   Create .env.local file and set:');
      console.error('   HYDROMANCER_API_TOKEN=sk_xxx');
      console.error('');
      console.error('   Or use --mock for testing with mock data');
      process.exit(1);
    }

    console.log('📥 Fetching data...');
    const fetcher = new BuilderFillsFetcher(
      config.hydromancer.restApiUrl,
      config.hydromancer.apiToken
    );
    
    let fills;
    if (options.mock) {
      fills = fetcher.generateMockData(builderCode, startTime, endTime, 50);
    } else {
      try {
        fills = await fetcher.fetchBuilderFills(builderCode, startTime, endTime);
      } catch (error) {
        console.error('⚠️  API failed, using mock data');
        fills = fetcher.generateMockData(builderCode, startTime, endTime, 50);
      }
    }

    console.log(`✅ Retrieved ${fills.length} records\n`);

    console.log('💾 Saving data...');
    for (const fill of fills) {
      await storage.saveBuilderFill(fill);
    }
    console.log('✅ Saved successfully\n');

    console.log('📊 Analyzing...');
    const analyzer = new CommissionAnalyzer();
    const report = analyzer.analyze(builderCode, fills, startTime, endTime);
    console.log(analyzer.formatConsoleOutput(report));

    if (options.export) {
      const outputDir = config.output.path;
      await fs.mkdir(outputDir, { recursive: true });
      
      const filename = options.output || `commission-report-${Date.now()}.${options.export}`;
      const outputPath = `${outputDir}/${filename}`;
      
      if (options.export === 'json') {
        await fs.writeFile(outputPath, JSON.stringify(report, null, 2));
        console.log(`📄 Exported JSON: ${outputPath}`);
      } else if (options.export === 'csv') {
        const csv = analyzer.exportCSV(report);
        await fs.writeFile(outputPath, csv);
        console.log(`📄 Exported CSV: ${outputPath}`);
      }
      console.log('');
    }

    await storage.close();
    console.log('✨ Done!');
  } catch (error) {
    console.error('❌ Error occurred:', error);
    process.exit(1);
  }
}

function parseTime(timeStr: string): number | null {
  if (!timeStr) return null;
  const formats = ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm', 'YYYY-MM-DD'];
  for (const format of formats) {
    const parsed = dayjs(timeStr, format);
    if (parsed.isValid()) return parsed.valueOf();
  }
  return null;
}

main();

