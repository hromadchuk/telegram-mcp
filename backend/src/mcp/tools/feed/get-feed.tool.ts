import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import { Long, PeersIndex } from '@mtcute/core';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { feedPositionSchema, getFeedPosition } from '../../common/feed/feed-position.js';
import { serializeFeedMessage, serializeFeedPosition } from '../../common/serializers/feed.serializer.js';
import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { PeerReferenceService } from '../../peer-reference.service.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = z.object({
  filter_id: z.number().int().default(0),
  limit: z.number().int().min(1).max(100).default(20),
  offset_position: feedPositionSchema.optional().describe('Pass nextOffset from the previous page.'),
  offset_to_max_read: z.boolean().optional().describe('Start at the last read position.'),
  add_offset: z.number().int().default(0),
  min_position: feedPositionSchema.optional(),
  max_position: feedPositionSchema.optional(),
});

@McpTool({
  name: 'get_feed',
  title: 'Get feed',
  description:
    'Returns posts from the Telegram subscription feed without marking them as read. Use get_for_you_feed for recommendations.',
  requiresClient: true,
  inputSchema,
  annotations: { readOnlyHint: true },
})
@Injectable()
export class GetFeedTool implements TelegramMcpToolHandler {
  public constructor(private readonly peerReferenceService: PeerReferenceService) {}

  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const params = inputSchema.parse(input);
    const feed = await client.call({
      _: 'feed.getFeed',
      filterId: params.filter_id,
      limit: params.limit,
      offsetPosition: params.offset_position && getFeedPosition(params.offset_position),
      offsetToMaxRead: params.offset_to_max_read,
      addOffset: params.add_offset,
      minPosition: params.min_position && getFeedPosition(params.min_position),
      maxPosition: params.max_position && getFeedPosition(params.max_position),
      hash: Long.ZERO,
    });

    if (feed._ === 'feed.feedMessagesNotModified') {
      return jsonResult({ filterId: params.filter_id, notModified: true, messages: [], nextOffset: null });
    }

    const peers = PeersIndex.from(feed);
    const messages = feed.messages
      .map((message) => serializeFeedMessage(message, peers, this.peerReferenceService))
      .filter((message) => message !== null);
    const minPosition = feed.minPosition ? serializeFeedPosition(feed.minPosition) : null;

    return jsonResult({
      filterId: params.filter_id,
      notModified: false,
      messages,
      nextOffset: minPosition ?? messages.at(-1)?.position ?? null,
      maxPosition: feed.maxPosition ? serializeFeedPosition(feed.maxPosition) : null,
      minPosition,
      readMaxPosition: feed.readMaxPosition ? serializeFeedPosition(feed.readMaxPosition) : null,
    });
  }
}
