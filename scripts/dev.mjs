import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const backendEntry = path.resolve(rootDir, 'backend/src/server.js');
const frontendDir = path.resolve(rootDir, 'frontend');
const viteBin = path.resolve(rootDir, 'node_modules/vite/bin/vite.js');

const apiProc = spawn(process.execPath, [backendEntry], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3001' },
});

const viteProc = spawn(process.execPath, [viteBin, '--port', '5173', '--strictPort'], {
  cwd: frontendDir,
  stdio: 'inherit',
  env: process.env,
});

function cleanup(code = 0) {
  if (!apiProc.killed) apiProc.kill();
  if (!viteProc.killed) viteProc.kill();
  process.exit(code);
}

apiProc.on('exit', (code) => {
  if (code && code !== 0) cleanup(code);
});
viteProc.on('exit', (code) => {
  cleanup(code ?? 0);
});
process.on('SIGINT', () => cleanup(0));
process.on('SIGTERM', () => cleanup(0));
