import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const srcArg = process.argv[2];
if (!srcArg) {
  console.error('Usage: node scripts/restore-db.mjs <path-to-backup.sqlite>');
  process.exit(1);
}

const backupFile = path.resolve(process.cwd(), srcArg);
const targetDbPath = path.resolve(process.cwd(), process.env.DB_PATH || 'server/data/locked-in.sqlite');

if (!fs.existsSync(backupFile)) {
  console.error(`Backup file not found: ${backupFile}`);
  process.exit(1);
}

// Verify integrity of backup before restoring
const checkDb = new DatabaseSync(backupFile, { readOnly: true });
try {
  const integrity = checkDb.prepare('PRAGMA integrity_check').get();
  if (integrity?.integrity_check !== 'ok') {
    console.error('Backup failed integrity check:', integrity);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(targetDbPath), { recursive: true });

  // Safety snapshot of current DB before overwriting
  if (fs.existsSync(targetDbPath)) {
    const preRestore = `${targetDbPath}.pre-restore-${Date.now()}`;
    fs.copyFileSync(targetDbPath, preRestore);
    console.log(`Safety snapshot of existing DB saved to: ${preRestore}`);
    // Remove stale WAL/SHM files before restoring clean snapshot
    for (const suffix of ['-wal', '-shm']) {
      if (fs.existsSync(`${targetDbPath}${suffix}`)) {
        fs.rmSync(`${targetDbPath}${suffix}`, { force: true });
      }
    }
    fs.rmSync(targetDbPath, { force: true });
  }

  checkDb.prepare('VACUUM INTO ?').run(targetDbPath);
  console.log(`Database restored successfully from ${backupFile} -> ${targetDbPath}`);
} finally {
  checkDb.close();
}
