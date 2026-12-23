import { Injectable } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';

import { LocalSession } from '../session.js';
import {
  MCP_TOOL_METADATA,
  type McpToolHandler,
  type McpToolOptions,
  type TelegramMcpToolHandler,
} from './decorators/mcp-tool.decorator.js';

interface ToolProvider {
  handler: McpToolHandler | TelegramMcpToolHandler;
  options: McpToolOptions;
}

@Injectable()
export class McpToolRegistry {
  public constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly session: LocalSession,
  ) {}

  public register(server: McpServer): void {
    const names = new Set<string>();

    for (const { handler, options } of this.getTools()) {
      if (names.has(options.name)) {
        throw new Error(`MCP tool ${options.name} is registered more than once.`);
      }

      names.add(options.name);

      const config = {
        title: options.title,
        description: options.description,
        annotations: options.annotations,
        outputSchema: options.outputSchema,
      };

      if (options.inputSchema) {
        server.registerTool(options.name, { ...config, inputSchema: options.inputSchema }, (input) =>
          this.execute(handler, options.requiresClient, input),
        );
      } else {
        server.registerTool(options.name, config, () => this.execute(handler, options.requiresClient));
      }
    }
  }

  private getTools(): ToolProvider[] {
    const tools: ToolProvider[] = [];

    for (const { instance } of this.discoveryService.getProviders()) {
      if (!instance || typeof instance !== 'object') {
        continue;
      }

      const options = Reflect.getOwnMetadata(MCP_TOOL_METADATA, instance.constructor) as McpToolOptions | undefined;

      if (!options) {
        continue;
      }

      if (!('execute' in instance) || typeof instance.execute !== 'function') {
        throw new Error(`MCP tool ${options.name} must implement execute().`);
      }

      tools.push({
        handler: instance as McpToolHandler | TelegramMcpToolHandler,
        options,
      });
    }

    return tools;
  }

  private async execute(
    handler: McpToolHandler | TelegramMcpToolHandler,
    requiresClient: boolean | undefined,
    input?: unknown,
  ): Promise<CallToolResult> {
    if (!requiresClient) {
      return (handler as McpToolHandler).execute(input);
    }

    const tool = handler as TelegramMcpToolHandler;

    return this.session.run((client) => tool.execute(client, input));
  }
}
