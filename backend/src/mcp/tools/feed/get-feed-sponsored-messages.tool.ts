import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { serializeFeedSponsoredMessage } from '../../common/serializers/feed.serializer.js';
import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = z.object({
  for_you: z.boolean().default(false).describe('Use the For You feed instead of the subscription feed.'),
});

@McpTool({
  name: 'get_feed_sponsored_messages',
  title: 'Get sponsored feed messages',
  description: 'Returns sponsored messages for a Telegram feed without reporting views or clicks.',
  requiresClient: true,
  inputSchema,
  annotations: { readOnlyHint: true },
})
@Injectable()
export class GetFeedSponsoredMessagesTool implements TelegramMcpToolHandler {
  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const { for_you } = inputSchema.parse(input);
    const result = await client.call({ _: 'feed.getSponsoredMessages', forYou: for_you });

    if (result._ === 'messages.sponsoredMessagesEmpty') {
      return jsonResult({ messages: [] });
    }

    return jsonResult({
      messages: result.messages.map(serializeFeedSponsoredMessage),
      postsBetween: result.postsBetween ?? null,
      firstAfterPosts: result.firstAfterPosts ?? null,
      startDelay: result.startDelay ?? null,
      betweenDelay: result.betweenDelay ?? null,
    });
  }
}
