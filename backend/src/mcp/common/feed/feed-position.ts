import { parseMarkedPeerId, type tl } from '@mtcute/core';
import { z } from 'zod';

export const feedPositionSchema = z.object({
  date: z.number().int().min(0),
  chat_id: z.number().int(),
  id: z.number().int().positive(),
});

type FeedPosition = z.infer<typeof feedPositionSchema>;

export function getFeedPosition(position: FeedPosition): tl.TypeFeedPosition {
  const [type, id] = parseMarkedPeerId(position.chat_id);
  let peer: tl.TypePeer;

  switch (type) {
    case 'channel':
      peer = { _: 'peerChannel', channelId: id };
      break;
    case 'chat':
      peer = { _: 'peerChat', chatId: id };
      break;
    case 'user':
      peer = { _: 'peerUser', userId: id };
      break;
  }

  return { _: 'feedPosition', date: position.date, peer, id: position.id };
}
