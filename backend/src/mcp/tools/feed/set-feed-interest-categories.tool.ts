import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = z.object({
  category_ids: z
    .array(z.number().int())
    .min(1)
    .describe('Complete selection of IDs from get_feed_interest_categories.'),
});

@McpTool({
  name: 'set_feed_interest_categories',
  title: 'Set feed interests',
  description: 'Replaces the selected interests for For You recommendations. Include any existing interests to keep.',
  requiresClient: true,
  inputSchema,
  annotations: { destructiveHint: true, idempotentHint: true },
})
@Injectable()
export class SetFeedInterestCategoriesTool implements TelegramMcpToolHandler {
  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const { category_ids } = inputSchema.parse(input);
    const categoryIds = [...new Set(category_ids)];
    const success = await client.call({ _: 'feed.setInterestCategories', categoryIds });

    return jsonResult({ success, categoryIds });
  }
}
