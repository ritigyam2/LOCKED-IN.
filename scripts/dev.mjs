import { spawn } from 'node:child_process';
import path from 'node:path';

const apiProc = spawn(process.execPath, ['server/server.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3001' },
});

const viteBin = path.resolve(process.cwd(), 'node_modules/vite/bin/vite.js');
const viteProc = spawn(process.execPath, [viteBin, '--port', '5173', '--strictPort'], {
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
