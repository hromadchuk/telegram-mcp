import { MemoryStorage, TelegramClient, tl } from '@mtcute/node';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';

import { readCredentials, type TelegramCredentials } from './credentials.js';
import { signIn } from './login.js';

type TelegramAction<T> = (client: TelegramClient) => T | Promise<T>;

const sessionErrors = new Set(['AUTH_KEY_UNREGISTERED', 'SESSION_REVOKED', 'SESSION_EXPIRED', 'AUTH_KEY_DUPLICATED']);

function isSessionExpired(error: unknown): boolean {
  return tl.RpcError.is(error) && sessionErrors.has(error.text);
}

async function withTelegram<T>(credentials: TelegramCredentials, action: TelegramAction<T>): Promise<T> {
  const client = new TelegramClient({
    apiId: credentials.apiId,
    apiHash: credentials.apiHash,
    storage: new MemoryStorage(),
    disableUpdates: true,
    logLevel: 0,
    network: { middlewares: [] },
  });

  try {
    await client.importSession(credentials.session);

    return await action(client);
  } finally {
    await client.destroy();
  }
}

@Injectable()
export class LocalSession implements OnModuleDestroy {
  private readonly controller = new AbortController();
  private loginInProgress?: Promise<TelegramCredentials>;

  public async verify(): Promise<void> {
    const saved = await readCredentials();

    if (saved) {
      try {
        await withTelegram(saved, (client) => client.getMe());

        return;
      } catch (error) {
        if (!isSessionExpired(error)) {
          throw error;
        }
      }
    }

    const credentials = await this.login();

    await withTelegram(credentials, (client) => client.getMe());
  }

  public async run<T>(action: TelegramAction<T>): Promise<T> {
    let credentials = await readCredentials();

    if (!credentials) {
      credentials = await this.login();
    }

    try {
      return await withTelegram(credentials, action);
    } catch (error) {
      if (!isSessionExpired(error)) {
        throw error;
      }

      await this.login();

      throw new Error('Telegram reconnected. The original operation was not repeated.', { cause: error });
    }
  }

  public onModuleDestroy() {
    this.controller.abort();
  }

  private async login(): Promise<TelegramCredentials> {
    if (this.loginInProgress) {
      return this.loginInProgress;
    }

    this.loginInProgress = signIn(this.controller.signal);

    try {
      return await this.loginInProgress;
    } finally {
      this.loginInProgress = undefined;
    }
  }
}
