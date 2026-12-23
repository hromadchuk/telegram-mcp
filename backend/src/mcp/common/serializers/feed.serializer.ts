import { getMarkedPeerId, Message, type PeersIndex, type tl } from '@mtcute/core';

import type { PeerReferenceService } from '../../peer-reference.service.js';
import { serializeMessage } from './message.serializer.js';

export function serializeFeedPosition(position: tl.TypeFeedPosition): Record<string, unknown> {
  return { date: position.date, chat_id: getMarkedPeerId(position.peer), id: position.id };
}

export function serializeFeedMessage(
  raw: tl.TypeMessage,
  peers: PeersIndex,
  peerReferenceService: PeerReferenceService,
) {
  if (raw._ === 'messageEmpty') {
    return null;
  }

  const message = new Message(raw, peers);
  const chat = message.chat;
  const linkable = chat.type === 'chat' && (chat.chatType === 'channel' || chat.chatType === 'supergroup');

  return {
    ...serializeMessage(message),
    chat_ref: chat.isMin ? null : peerReferenceService.fromPeer(chat),
    position: { date: raw.date, chat_id: chat.id, id: message.id },
    link: linkable ? message.link : null,
    views: message.views,
    forwards: message.forwards,
    replies: message.replies?.count ?? null,
  };
}

export function serializeFeedItem(
  item: tl.TypeFeedItem,
  peers: PeersIndex,
  peerReferenceService: PeerReferenceService,
): Record<string, unknown> | null {
  if (item._ === 'feedItemInterestCategories') {
    return { type: 'interest_categories' };
  }

  if (item._ === 'feedItemMessage') {
    const message = serializeFeedMessage(item.message, peers, peerReferenceService);

    return message ? { type: 'message', message } : null;
  }

  const messages = item.messages
    .map((message) => serializeFeedMessage(message, peers, peerReferenceService))
    .filter((message) => message !== null);

  return messages.length ? { type: 'message_group', messages } : null;
}

export function serializeFeedInterestCategory(category: tl.feed.TypeInterestCategory): Record<string, unknown> {
  return {
    id: category.id,
    title: category.title,
    emoji: category.emoji ?? null,
    emojiDocumentId: category.emojiDocumentId?.toString() ?? null,
  };
}

export function serializeFeedSponsoredMessage(message: tl.TypeSponsoredMessage): Record<string, unknown> {
  return {
    randomId: Buffer.from(message.randomId).toString('base64'),
    title: message.title,
    text: message.message,
    url: message.url,
    buttonText: message.buttonText,
    sponsorInfo: message.sponsorInfo ?? null,
    additionalInfo: message.additionalInfo ?? null,
    isRecommended: message.recommended ?? false,
    canReport: message.canReport ?? false,
  };
}
