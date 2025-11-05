import fs from 'fs';
import path from 'path';
import { config as loadEnv } from 'dotenv';
import { Config } from './types';

loadEnv();

const CONFIG_PATH = path.join(process.cwd(), 'config.json');
let config: Config | null = null;

export function loadConfig(): Config {
  if (config) {
    return config;
  }

  try {
    const configFile = fs.readFileSync(CONFIG_PATH, 'utf-8');
    config = JSON.parse(configFile) as Config;
    
    // Load API token from environment variable (higher priority)
    if (process.env.HYDROMANCER_API_TOKEN) {
      config.hydromancer.apiToken = process.env.HYDROMANCER_API_TOKEN;
    }
    
    // Load builder code from environment variable (optional)
    if (process.env.BUILDER_CODE) {
      config.builder.code = process.env.BUILDER_CODE;
    }
    
    return config;
  } catch (error) {
    console.error('❌ Failed to load configuration:', error);
    throw new Error('Unable to load config.json');
  }
}

export function getConfig(): Config {
  if (!config) {
    return loadConfig();
  }
  return config;
}

export function updateConfig(updates: Partial<Config>): void {
  config = { ...getConfig(), ...updates };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

