import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import type { TelegramClient } from '@mtcute/node';
import { z } from 'zod';

import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { PeerReferenceService, withRequiredChatTarget } from '../../peer-reference.service.js';
import { jsonResult } from '../../tool-result.js';

const inputSchema = withRequiredChatTarget({
  message_id: z.number().int().positive(),
});

@McpTool({
  name: 'dislike_feed_post',
  title: 'Dislike feed post',
  description: 'Dislikes a Telegram feed post.',
  requiresClient: true,
  inputSchema,
  annotations: { readOnlyHint: false },
})
@Injectable()
export class DislikeFeedPostTool implements TelegramMcpToolHandler {
  public constructor(private readonly peerReferenceService: PeerReferenceService) {}

  public async execute(client: TelegramClient, input: unknown): Promise<CallToolResult> {
    const params = inputSchema.parse(input);
    const target = this.peerReferenceService.resolveTarget(params);
    const peer = await client.resolvePeer(target);
    const success = await client.call({ _: 'feed.dislikePost', peer, msgId: params.message_id });

    return jsonResult({ success });
  }
}
