import 'reflect-metadata';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { NestFactory } from '@nestjs/core';

import packageJson from '../../package.json' with { type: 'json' };
import { McpModule } from './mcp/mcp.module.js';
import { McpToolRegistry } from './mcp/mcp-tool.registry.js';
import { clients, install } from './install.js';
import { LocalSession } from './session.js';

async function main(command = 'serve') {
  if (command === 'install') {
    const client = clients.parse(process.argv[3]);

    await new LocalSession().verify();

    try {
      await install(client);
    } catch {
      throw new Error('Could not update ' + client + ' settings. Check configuration syntax and write access.');
    }

    console.log('Telegram connected and verified. Local MCP configured for ' + client + '.');

    return;
  }

  if (command !== 'serve') {
    throw new Error('Unknown command.');
  }

  const app = await NestFactory.createApplicationContext(McpModule, { logger: false, abortOnError: false });
  const registry = app.get(McpToolRegistry);
  const transport = serveStdio(() => {
    const server = new McpServer({ name: 'telegram-local-mcp', version: packageJson.version });

    registry.register(server);

    return server;
  });

  process.stdin.once('end', async () => {
    await transport.close();
    await app.close();
  });
}

try {
  await main(process.argv[2]);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not start Telegram MCP.');
  process.exitCode = 1;
}
