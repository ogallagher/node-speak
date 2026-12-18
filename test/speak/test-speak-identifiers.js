'use strict';

// The files generated from packages/nspeak-identifiers are current, and the
// package version is the nspeak version plus a counter.

const common = require('../common');
const path = require('path');
const { spawnSync } = require('child_process');
const { spawnSyncAndExitWithoutError } = require('../common/child_process');

const python = process.env.PYTHON || 'python3';
if (spawnSync(python, ['--version']).error)
  common.skip(`${python} is not available`);

const root = path.join(__dirname, '..', '..');
spawnSyncAndExitWithoutError(python, [
  path.join(root, 'tools', 'gen-speak-identifiers.py'), '--check',
], { cwd: root });
