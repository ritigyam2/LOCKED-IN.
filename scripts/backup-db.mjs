import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbPath = path.resolve(process.cwd(), process.env.DB_PATH || 'server/data/locked-in.sqlite');
const backupDir = path.resolve(process.cwd(), process.env.BACKUP_DIR || 'backups');

if (!fs.existsSync(dbPath)) {
  console.error(`Database file not found at ${dbPath}`);
  process.exit(1);
}

fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outFile = path.join(backupDir, `locked-in-backup-${stamp}.sqlite`);

const sourceDb = new DatabaseSync(dbPath);
try {
  sourceDb.exec('PRAGMA busy_timeout = 5000;');
  sourceDb.prepare('VACUUM INTO ?').run(outFile);
  console.log(`Backup created successfully: ${outFile}`);
} finally {
  sourceDb.close();
}
