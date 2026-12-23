import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import { PeersIndex } from '@mtcute/core';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { serializeFeedItem } from '../../common/serializers/feed.serializer.js';
import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { PeerReferenceService } from '../../peer-reference.service.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  query: z.string().trim().min(1).optional().describe('Search the For You feed for a topic.'),
  refresh: z.boolean().optional().describe('Request fresh recommendations.'),
});

@McpTool({
  name: 'get_for_you_feed',
  title: 'Get For You feed',
  description: 'Returns or searches recommended Telegram posts, preserving albums and interest selection prompts.',
  requiresClient: true,
  inputSchema,
  annotations: { readOnlyHint: true },
})
@Injectable()
export class GetForYouFeedTool implements TelegramMcpToolHandler {
  public constructor(private readonly peerReferenceService: PeerReferenceService) {}

  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const { limit, query, refresh } = inputSchema.parse(input);
    const feed = await client.call({ _: 'feed.getForYou', limit, query, refresh });
    const peers = PeersIndex.from(feed);
    const items = feed.items
      .map((item) => serializeFeedItem(item, peers, this.peerReferenceService))
      .filter((item) => item !== null);

    return jsonResult({ items, recommendationId: feed.recommendationId?.toString() ?? null });
  }
}
