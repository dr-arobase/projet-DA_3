import { describe, test, expect } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const backendDirectory = fileURLToPath(new URL('../../../', import.meta.url));

function runScript(args, nodeEnv = 'development') {
  return spawnSync(process.execPath, ['scripts/set-passwords.js', ...args], {
    cwd: backendDirectory,
    encoding: 'utf8',
    env: {
      ...process.env,
      DATABASE_URL: 'sqlite::memory:',
      NODE_ENV: nodeEnv,
    },
  });
}

describe('scripts/set-passwords.js', () => {
  test('refuse de modifier les comptes sans confirmation explicite', () => {
    const result = runScript(['mot-de-passe-test']);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/--oui/);
  });

  test('refuse de modifier les comptes en production même avec confirmation', () => {
    const result = runScript(['mot-de-passe-test', '--oui'], 'production');

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/production/);
  });
});
