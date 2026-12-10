import 'dotenv/config';
import { spawn } from 'node:child_process';

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch('http://localhost:5000/api/v1/health');
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Server did not start in time');
}

async function run() {
  const serverProc = spawn('node', ['dist/server.js'], {
    env: { ...process.env, NODE_ENV: 'test' },
    stdio: 'inherit',
  });

  try {
    await waitForServer();
    const newmanProc = spawn(
      'npx.cmd',
      [
        '--yes',
        'newman',
        'run',
        'docs/Ecommerce-Backend.postman_collection.json',
        '--env-var',
        `adminPassword=${process.env.ADMIN_PASSWORD || ''}`,
      ],
      { stdio: 'inherit', shell: true }
    );

    const code: number = await new Promise((resolve) => {
      newmanProc.on('close', (c) => resolve(c ?? 1));
    });
    if (code !== 0) process.exit(code);
  } finally {
    serverProc.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
