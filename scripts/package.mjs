import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { build } from 'esbuild';
import { zipSync } from 'fflate';

const windows = process.platform === 'win32';
const target = process.platform + '-' + process.arch;
const runtime = windows ? dirname(process.execPath) : resolve(dirname(process.execPath), '..');
const modules = 'backend/node_modules';
const keyring = '@napi-rs/keyring';
const native = readdirSync(join(modules, '@napi-rs')).find((dir) => dir.startsWith('keyring-' + target));
const license = ['LICENSE', 'LICENSE.txt', 'share/doc/node/LICENSE'].find((name) => existsSync(join(runtime, name)));

if (!native || !license) {
  throw new Error('Build with the official Node.js distribution and the native keyring for ' + target);
}

const bundle = await build({
  entryPoints: ['backend/dist/main.js'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  write: false,
  metafile: true,
  external: [
    keyring,
    '@nestjs/microservices',
    '@nestjs/websockets',
    '@nestjs/platform-express',
    'class-transformer',
    'class-validator',
  ],
  banner: {
    js: "import { createRequire as nodeRequire } from 'node:module'; const require = nodeRequire(import.meta.url);",
  },
});
const files = {
  'main.mjs': bundle.outputFiles[0].contents,
  'licenses/node.txt': readFileSync(join(runtime, license)),
  [windows ? 'node.exe' : 'node']: [readFileSync(process.execPath), { os: 3, attrs: 0o100755 << 16 }],
};

function include(root, path) {
  files[path] = readFileSync(join(root, path));
}

for (const file of [
  'index.html',
  'favicon.svg',
  '.vite/license.md',
  ...readdirSync('backend/dist/ui/assets').map((name) => 'assets/' + name),
]) {
  include('backend/dist', 'ui/' + file);
}

for (const file of ['index.js', 'package.json', 'LICENSE']) {
  include('backend', 'node_modules/' + keyring + '/' + file);
}

for (const file of ['mtcute.wasm', 'mtcute-simd.wasm', 'package.json', 'LICENSE']) {
  include('backend', 'node_modules/@mtcute/wasm/' + file);
}

const nativeDir = join(modules, '@napi-rs', native);
const binary = readdirSync(nativeDir).find((file) => file.endsWith('.node'));

files['node_modules/' + keyring + '/' + binary] = readFileSync(join(nativeDir, binary));
files['licenses/keyring.md'] = readFileSync(join(nativeDir, 'LICENSE.third-party.md'));

const packages = new Set(
  Object.keys(bundle.metafile.inputs)
    .map((path) => path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0])
    .filter(Boolean),
);

for (const pkg of packages) {
  const notice = readdirSync(pkg).find((file) => /^licen[sc]e(\.(md|txt))?$/i.test(file));

  if (notice) {
    files['licenses/' + pkg.split('node_modules/').pop() + '.txt'] = readFileSync(join(pkg, notice));
  }
}

mkdirSync('dist', { recursive: true });
writeFileSync('dist/telegram-mcp-' + target + '.zip', zipSync(files, { level: 4 }));
