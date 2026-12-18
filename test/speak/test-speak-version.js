'use strict';

// The nspeak version is the Node version, then "-speak." and the version of
// nspeak itself, and nspeak-identifiers adds a counter to it.

require('../common');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSyncAndAssert } = require('../common/child_process');

const root = path.join(__dirname, '..', '..');
const header = fs.readFileSync(path.join(root, 'src', 'node_version.h'), 'utf8');
function define(name) {
  const match = new RegExp(`^#define ${name} (\\d+)$`, 'm').exec(header);
  assert(match, name);
  return match[1];
}
const nodeVersion = ['MAJOR', 'MINOR', 'PATCH']
  .map((part) => define(`NODE_${part}_VERSION`)).join('.');
const speakVersion = ['MAJOR', 'MINOR', 'PATCH']
  .map((part) => define(`NODE_SPEAK_${part}_VERSION`)).join('.');
const version = `${nodeVersion}-speak.${speakVersion}`;

assert.strictEqual(process.version, `v${version}`);
assert.strictEqual(process.versions.node, version);
spawnSyncAndAssert(process.execPath, ['--version'], { stdout: `v${version}\n` });

const { version: packageVersion } = JSON.parse(fs.readFileSync(
  path.join(root, 'packages', 'nspeak-identifiers', 'package.json'), 'utf8'));
assert.match(packageVersion, new RegExp(`^${version.replaceAll('.', '\\.')}\\.\\d+$`));
