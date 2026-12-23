import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { feedPositionSchema, getFeedPosition } from '../../common/feed/feed-position.js';
import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = z.object({
  filter_id: z.number().int().default(0),
  max_position: feedPositionSchema.describe('Use the position of the last post to mark as read from get_feed.'),
});

@McpTool({
  name: 'mark_feed_as_read',
  title: 'Mark feed as read',
  description: 'Marks the subscription feed as read through a specific position. Use the same filter_id as get_feed.',
  requiresClient: true,
  inputSchema,
  annotations: { idempotentHint: true },
})
@Injectable()
export class MarkFeedAsReadTool implements TelegramMcpToolHandler {
  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const { filter_id, max_position } = inputSchema.parse(input);

    await client.call({ _: 'feed.readFeed', filterId: filter_id, maxPosition: getFeedPosition(max_position) });

    return jsonResult({ success: true });
  }
}
