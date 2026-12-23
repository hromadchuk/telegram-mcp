import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { parse, stringify } from 'smol-toml';
import { z } from 'zod';

const name = 'telegram-local-mcp';
const command = process.execPath;
const args = [process.argv[1], 'serve'];
const settings = z.record(z.string(), z.unknown());

function codex(source: string) {
  const config = parse(source);
  const servers = settings.parse(config.mcp_servers ?? {});
  const server = settings.parse(servers[name] ?? {});

  for (const key of ['url', 'auth', 'oauth', 'enabled', 'http_headers', 'env_http_headers', 'bearer_token_env_var']) {
    delete server[key];
  }

  servers[name] = { ...server, command, args };

  const table = stringify({ mcp_servers: { [name]: servers[name] } });
  const sections = source.split(/(?=^\[)/m);
  const index = sections.findIndex((section) => section.startsWith('[mcp_servers.' + name + ']'));

  if (index < 0) {
    sections.push('\n' + table);
  } else {
    sections[index] = table + '\n';
  }

  const updated = sections.join('').trimEnd() + '\n';

  if (!isDeepStrictEqual(parse(updated), { ...config, mcp_servers: servers })) {
    throw new Error('Cannot safely update Codex settings.');
  }

  return updated;
}

function claude(source: string, desktop: boolean) {
  const config = settings.parse(JSON.parse(source || '{}'));
  const servers = settings.parse(config.mcpServers ?? {});
  const server = desktop ? { command, args } : { type: 'stdio', command, args };

  config.mcpServers = { ...servers, [name]: server };

  return JSON.stringify(config, null, 2) + '\n';
}

async function update(path: string, edit: (source: string) => string) {
  const read = () => (existsSync(path) ? readFile(path, 'utf8') : Promise.resolve(''));
  const original = await read();
  const updated = edit(original);

  if (original === updated) {
    return;
  }

  const temporary = path + '.' + process.pid + '.tmp';

  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(temporary, updated, { mode: 0o600, flag: 'wx' });
  try {
    if ((await read()) !== original) {
      throw new Error('Settings changed during setup. Please retry.');
    }

    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary);
    throw error;
  }
}

export const clients = z.enum(['codex', 'claude-code', 'claude-desktop']);

export function install(client: z.infer<typeof clients>) {
  const home = homedir();

  switch (client) {
    case 'codex':
      return update(join(process.env.CODEX_HOME ?? join(home, '.codex'), 'config.toml'), codex);
    case 'claude-code':
      return update(join(process.env.CLAUDE_CONFIG_DIR ?? home, '.claude.json'), (source) => claude(source, false));
    case 'claude-desktop': {
      const dirs = {
        darwin: join(home, 'Library', 'Application Support'),
        win32: process.env.APPDATA ?? join(home, 'AppData', 'Roaming'),
        linux: process.env.XDG_CONFIG_HOME ?? join(home, '.config'),
      };
      const dir = dirs[process.platform as keyof typeof dirs];

      return update(join(dir, 'Claude', 'claude_desktop_config.json'), (source) => claude(source, true));
    }
  }
}
