import { IStorage } from '../types';
import { JSONStorage } from './json-storage';
import { SQLiteStorage } from './sqlite-storage';
import fs from 'fs/promises';
import path from 'path';

export { JSONStorage } from './json-storage';
export { SQLiteStorage } from './sqlite-storage';

export async function createStorage(
  type: 'json' | 'sqlite',
  config: { path: string }
): Promise<IStorage> {
  const dir = path.dirname(config.path);
  await fs.mkdir(dir, { recursive: true });
  
  if (type === 'json') {
    const storage = new JSONStorage(config.path);
    await storage.initialize();
    return storage;
  } else if (type === 'sqlite') {
    return new SQLiteStorage(config.path);
  } else {
    throw new Error(`Unsupported storage type: ${type}`);
  }
}

