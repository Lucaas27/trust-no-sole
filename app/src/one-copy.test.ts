import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

// Two copies of a native library can crash the app, or draw with one version and measure another.
test('the app and the artwork share one copy of each native library', () => {
  const app = read('app/package.json').dependencies;
  for (const [name, version] of Object.entries(read('packages/art/package.json').peerDependencies)) {
    assert.equal(version, app[name], `${name} has a different version in packages/art/package.json`);
    const copies = ['', 'app/', 'packages/art/'].filter((folder) => existsSync(new URL(`${folder}node_modules/${name}/package.json`, root)));
    assert.equal(copies.length, 1, `${name} is installed in ${copies.length} places`);
  }
});
