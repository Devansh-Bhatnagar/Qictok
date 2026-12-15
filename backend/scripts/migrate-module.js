#!/usr/bin/env node
/**
 * Run one module's migrations: npm run migrate:module -- chat [up|down]
 * Run everything enabled, in dependency order: npm run migrate:all
 * Each module keeps its own history table (pgmigrations_<id>), so modules can be added or removed
 * independently. Core uses the original backend/migrations folder and table.
 */
require('dotenv/config');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dirOf = (id) => (id === 'core' ? 'migrations' : `src/modules/${id}/migrations`);
const run = (id, dir = 'up') => {
  const folder = dirOf(id);
  if (!fs.existsSync(path.join(root, folder))) return console.log(`- ${id}: no migrations`);
  const table = id === 'core' ? 'pgmigrations' : `pgmigrations_${id.replace(/-/g, '_')}`;
  console.log(`- ${id}: ${dir}`);
  execFileSync('npx', ['node-pg-migrate', dir, '-m', folder, '--migrations-table', table, '--migration-file-language', 'sql'], {
    cwd: root,
    stdio: 'inherit',
  });
};

const [, , id, dir] = process.argv;
if (id === '--all') {
  const compiled = path.join(root, 'dist/modules/registry.js');
  if (!fs.existsSync(compiled)) require('tsx/cjs');
  const { loadModules } = require(fs.existsSync(compiled) ? compiled : path.join(root, 'src/modules/registry.ts'));
  for (const m of loadModules(process.env.MODULES_ENABLED)) run(m.id, 'up');
} else if (id) run(id, dir || 'up');
else {
  console.error('Usage: npm run migrate:module -- <module-id> [up|down] or npm run migrate:all');
  process.exit(1);
}
