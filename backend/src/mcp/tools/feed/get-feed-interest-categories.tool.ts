import { Injectable } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/server';
import { Long } from '@mtcute/core';
import type { TelegramClient } from '@mtcute/node';

import { serializeFeedInterestCategory } from '../../common/serializers/feed.serializer.js';
import { McpTool, type TelegramMcpToolHandler } from '../../decorators/mcp-tool.decorator.js';
import { jsonResult } from '../../tool-result.js';

@McpTool({
  name: 'get_feed_interest_categories',
  title: 'Get feed interests',
  description: 'Lists the available For You interest categories and the IDs currently selected.',
  requiresClient: true,
  annotations: { readOnlyHint: true },
})
@Injectable()
export class GetFeedInterestCategoriesTool implements TelegramMcpToolHandler {
  public async execute(client: TelegramClient): Promise<CallToolResult> {
    const interests = await client.call({ _: 'feed.getInterestCategories', hash: Long.ZERO });

    if (interests._ === 'feed.interestCategoriesNotModified') {
      return jsonResult({ notModified: true, categories: [], selected: [] });
    }

    return jsonResult({
      notModified: false,
      categories: interests.categories.map(serializeFeedInterestCategory),
      selected: interests.selected,
    });
  }
}
