import { buildCorpus } from '../../../seed/generators/corpus.builder';
import { joinAttachments, splitAttachments } from './attachments-split.util';
import { CorpusDto } from '../../corpus/types/corpus.types';

describe('attachments split', () => {
  const corpus = JSON.parse(JSON.stringify(buildCorpus())) as CorpusDto;
  const split = splitAttachments(corpus.chats);

  it('round-trips the real corpus', () => {
    expect(joinAttachments(split.chats, split.attachments)).toEqual(corpus.chats);
  });

  it('ids are unique', () => {
    expect(new Set(split.attachments.map((attachment) => attachment.id)).size).toBe(split.attachments.length);
  });

  it('messages keep no inline media and every attachId resolves', () => {
    const ids = new Set(split.attachments.map((attachment) => attachment.id));
    const messages = split.chats.flatMap((chat) => chat.days.flatMap((day) => day.msgs));
    expect(messages.some((message) => 'attach' in message)).toBe(false);
    expect(split.chats.some((chat) => 'gallery' in chat)).toBe(false);
    const attachIds = messages.flatMap((message) => (message.attachId ? [message.attachId] : []));
    expect(attachIds.length).toBeGreaterThan(0);
    expect(attachIds.every((attachId) => ids.has(attachId))).toBe(true);
  });

  it('stores each media item once (a message and its gallery entry share one document)', () => {
    const galleryCount = corpus.chats.reduce((sum, chat) => sum + (chat.gallery ?? []).length, 0);
    const messageOnly = corpus.chats.flatMap((chat) =>
      chat.days.flatMap((day) =>
        day.msgs.filter((message) => message.attach && !(chat.gallery ?? []).some((item) => item.msgId === message.id)),
      ),
    );
    expect(split.attachments.length).toBe(galleryCount + messageOnly.length);
  });

  it('covers every media kind', () => {
    const kinds = new Set(split.attachments.map((attachment) => attachment.kind));
    ['pdf', 'image', 'audio'].forEach((kind) => expect(kinds.has(kind)).toBe(true));
  });
});
