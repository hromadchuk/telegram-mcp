import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { LocalSession } from '../session.js';
import { McpToolRegistry } from './mcp-tool.registry.js';
import { PeerReferenceService } from './peer-reference.service.js';
import { GetMeTool } from './tools/account/get-me.tool.js';
import { GetChatTool } from './tools/chats/get-chat.tool.js';
import { GetContactsTool } from './tools/contacts/get-contacts.tool.js';
import { GetDialogsTool } from './tools/dialogs/get-dialogs.tool.js';
import { SearchChatsTool } from './tools/dialogs/search-chats.tool.js';
import { DislikeFeedPostTool } from './tools/feed/dislike-feed-post.tool.js';
import { GetFeedInterestCategoriesTool } from './tools/feed/get-feed-interest-categories.tool.js';
import { GetFeedSponsoredMessagesTool } from './tools/feed/get-feed-sponsored-messages.tool.js';
import { GetFeedTool } from './tools/feed/get-feed.tool.js';
import { GetForYouFeedTool } from './tools/feed/get-for-you-feed.tool.js';
import { LikeFeedPostTool } from './tools/feed/like-feed-post.tool.js';
import { MarkFeedAsReadTool } from './tools/feed/mark-feed-as-read.tool.js';
import { SetFeedInterestCategoriesTool } from './tools/feed/set-feed-interest-categories.tool.js';
import { GetGiftsTool } from './tools/gifts/get-gifts.tool.js';
import { SetGiftVisibilityTool } from './tools/gifts/set-gift-visibility.tool.js';
import { UpgradeGiftTool } from './tools/gifts/upgrade-gift.tool.js';
import { DownloadMediaTool } from './tools/media/download-media.tool.js';
import { SendAlbumTool } from './tools/media/send-album.tool.js';
import { SendFileTool } from './tools/media/send-file.tool.js';
import { SendPhotoTool } from './tools/media/send-photo.tool.js';
import { DeleteMessagesTool } from './tools/messages/delete-messages.tool.js';
import { EditMessageTool } from './tools/messages/edit-message.tool.js';
import { GetHistoryTool } from './tools/messages/get-history.tool.js';
import { GetMessagesTool } from './tools/messages/get-messages.tool.js';
import { MarkAsReadTool } from './tools/messages/mark-as-read.tool.js';
import { SearchMessagesTool } from './tools/messages/search-messages.tool.js';
import { SendMessageTool } from './tools/messages/send-message.tool.js';
import { CallMethodTool } from './tools/raw/call-method.tool.js';
import { GetMethodSchemaTool } from './tools/raw/get-method-schema.tool.js';
import { SearchMethodsTool } from './tools/raw/search-methods.tool.js';
import { TlCatalogService } from './tools/raw/tl-catalog.service.js';
import { GetStarsBalanceTool } from './tools/stars/get-stars-balance.tool.js';
import { GetStarsTransactionsTool } from './tools/stars/get-stars-transactions.tool.js';
import { ServerInfoTool } from './tools/system/server-info.tool.js';

@Module({
  imports: [DiscoveryModule],
  providers: [
    LocalSession,
    McpToolRegistry,
    PeerReferenceService,
    TlCatalogService,
    GetMeTool,
    GetChatTool,
    GetContactsTool,
    GetDialogsTool,
    SearchChatsTool,
    GetFeedTool,
    GetForYouFeedTool,
    GetFeedInterestCategoriesTool,
    SetFeedInterestCategoriesTool,
    LikeFeedPostTool,
    DislikeFeedPostTool,
    MarkFeedAsReadTool,
    GetFeedSponsoredMessagesTool,
    GetGiftsTool,
    SetGiftVisibilityTool,
    UpgradeGiftTool,
    DownloadMediaTool,
    SendAlbumTool,
    SendFileTool,
    SendPhotoTool,
    DeleteMessagesTool,
    EditMessageTool,
    GetHistoryTool,
    GetMessagesTool,
    MarkAsReadTool,
    SearchMessagesTool,
    SendMessageTool,
    CallMethodTool,
    GetMethodSchemaTool,
    SearchMethodsTool,
    GetStarsBalanceTool,
    GetStarsTransactionsTool,
    ServerInfoTool,
  ],
})
export class McpModule {}
