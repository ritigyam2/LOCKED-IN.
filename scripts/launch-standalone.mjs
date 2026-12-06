import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const backendEntry = path.resolve(rootDir, 'backend/src/server.js');
const distIndex = path.resolve(rootDir, 'frontend/dist/index.html');
const port = Number(process.env.PORT || 3001);
const baseUrl = `http://127.0.0.1:${port}`;
const shouldOpenBrowser = !process.argv.includes('--no-open');

async function isHealthy() {
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

function openBrowser(url) {
  if (!shouldOpenBrowser) return;
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
}

async function main() {
  if (await isHealthy()) {
    console.log(`LOCKED IN is already running at ${baseUrl}`);
    openBrowser(baseUrl);
    return;
  }

  if (!fs.existsSync(distIndex)) {
    console.log('Building frontend bundle first...');
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const build = spawnSync(npmCmd, ['--workspace=frontend', 'run', 'build'], {
      cwd: rootDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (build.status !== 0) {
      throw new Error('Frontend build failed; cannot start standalone server.');
    }
  }

  const child = spawn(process.execPath, [backendEntry], {
    cwd: rootDir,
    detached: true,
    windowsHide: true,
    stdio: 'ignore',
    env: { ...process.env, PORT: String(port) },
  });
  child.unref();

  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (await isHealthy()) {
      console.log(`LOCKED IN started in background at ${baseUrl} (PID ${child.pid})`);
      openBrowser(baseUrl);
      return;
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  throw new Error(`Timed out waiting for LOCKED IN server on ${baseUrl}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
