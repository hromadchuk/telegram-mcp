import { readStringSession } from '@mtcute/core/utils.js';
import { AsyncEntry } from '@napi-rs/keyring';
import { z } from 'zod';

export const credentialsSchema = z.strictObject({
  apiId: z.int32().positive(),
  apiHash: z.string().regex(/^[a-f0-9]{32}$/i),
  session: z.string().max(1024).refine(isUserSession),
});

export type TelegramCredentials = z.infer<typeof credentialsSchema>;

function isUserSession(session: string): boolean {
  try {
    const { authKey, primaryDcs, self } = readStringSession(session);

    return authKey.length === 256 && !!self?.userId && !self.isBot && !primaryDcs.main.testMode;
  } catch {
    return false;
  }
}

function credentialEntry() {
  return new AsyncEntry('sh.hro.telegram-mcp', 'telegram', { linux: { store: 'secret-service' } });
}

export async function readCredentials(): Promise<TelegramCredentials | null> {
  try {
    const stored = await credentialEntry().getPassword();

    if (stored === null) {
      return null;
    }

    return credentialsSchema.parse(JSON.parse(stored));
  } catch {
    throw new Error('Cannot read the Telegram session. Check access to the system credential store.');
  }
}

export async function saveCredentials(credentials: TelegramCredentials): Promise<void> {
  await credentialEntry().setPassword(JSON.stringify(credentials));
}
