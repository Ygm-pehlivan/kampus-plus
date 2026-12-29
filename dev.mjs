import { spawn } from 'node:child_process';

const api = spawn(process.execPath, ['server/server.mjs'], { stdio: 'inherit' });
const web = spawn('npx', ['vite', '--host'], { stdio: 'inherit' });

const stop = () => {
  api.kill('SIGTERM');
  web.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
api.on('exit', (code) => {
  if (code) process.exit(code);
});
web.on('exit', (code) => {
  if (code) process.exit(code);
});
