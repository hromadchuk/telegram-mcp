import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MemoryStorage, TelegramClient, tl } from '@mtcute/web';

import { QrCode } from './QrCode';
import { ConnectHeader } from './components/ConnectHeader';
import styles from './ConnectPage.module.css';

type Step = 'credentials' | 'qr' | 'password' | 'connected';

interface PasswordRequest {
  resolve: (password: string) => void;
  reject: (reason: unknown) => void;
}

export function ConnectPage() {
  const clientRef = useRef<TelegramClient | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const passwordRequestRef = useRef<PasswordRequest | null>(null);
  const [token] = useState(() => window.location.hash.slice(1));
  const [step, setStep] = useState<Step>('credentials');
  const [apiId, setApiId] = useState('');
  const [apiHash, setApiHash] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [qrExpiresAt, setQrExpiresAt] = useState<Date | null>(null);
  const [qrScanned, setQrScanned] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname);

    return () => {
      abortConnection();
      void clientRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    if (step !== 'qr' || !qrExpiresAt) {
      return;
    }

    const timer = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(timer);
  }, [qrExpiresAt, step]);

  if (!/^[a-f0-9]{64}$/.test(token) || step === 'connected') {
    const connected = step === 'connected';

    return (
      <main className={styles.page}>
        <div className={styles.shell}>
          <ConnectHeader />
          <section className={styles.card} role="status">
            <h1 className={styles.title}>{connected ? 'Signed in to Telegram' : 'Sign-in link expired'}</h1>
            <p className={styles.subtitle}>
              {connected
                ? 'You can close this window and return to your assistant.'
                : 'Ask your assistant to reopen Telegram sign-in.'}
            </p>
          </section>
        </div>
      </main>
    );
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await destroyClient();

      const numericApiId = Number(apiId);

      if (!Number.isInteger(numericApiId) || numericApiId <= 0 || numericApiId > 2147483647) {
        throw new Error('Check the API ID shown in your Telegram app settings.');
      }

      if (!/^[a-f0-9]{32}$/i.test(apiHash.trim())) {
        throw new Error('Check your API hash. It should contain 32 hexadecimal characters.');
      }

      const client = new TelegramClient({
        apiId: numericApiId,
        apiHash: apiHash.trim(),
        storage: new MemoryStorage(),
      });
      const abortController = new AbortController();

      clientRef.current = client;
      abortControllerRef.current = abortController;
      setQrScanned(false);
      setQrUrl('');
      setQrExpiresAt(null);

      await client.signInQr({
        abortSignal: abortController.signal,
        onUrlUpdated: (url, expires) => {
          setQrUrl(url);
          setQrExpiresAt(expires);
          setNow(Date.now());
          setStep('qr');
          setLoading(false);
        },
        onQrScanned: () => {
          setQrScanned(true);
        },
        password: requestPassword,
        invalidPasswordCallback: () => {
          setPassword('');
          setError('The two-step verification password is invalid.');
          setLoading(false);
        },
      });

      abortController.signal.throwIfAborted();
      await finish(client);
    } catch (reason) {
      if (!isAbortError(reason)) {
        setError(getErrorMessage(reason));
        setStep('credentials');
        await destroyClient();
      }
    } finally {
      setLoading(false);
    }
  }

  function requestPassword(): Promise<string> {
    setStep('password');
    setLoading(false);

    return new Promise((resolve, reject) => {
      passwordRequestRef.current = { resolve, reject };
    });
  }

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const request = passwordRequestRef.current;

    if (!request) {
      setError('Telegram connection was lost. Start again.');

      return;
    }

    passwordRequestRef.current = null;
    setError(null);
    setLoading(true);
    request.resolve(password);
  }

  async function finish(client: TelegramClient) {
    const session = await client.exportSession();

    await destroyClient();
    setPassword('');

    await saveSession(session);
    setApiId('');
    setApiHash('');
    setQrUrl('');
    setStep('connected');
  }

  async function saveSession(session: string) {
    const credentials = { apiId: Number(apiId), apiHash: apiHash.trim(), session };
    let response: Response;

    try {
      response = await fetch('/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(credentials),
      });
    } catch {
      throw new Error('Could not reach the local server. Ask your assistant to reopen Telegram sign-in.');
    }

    if (response.status === 403) {
      throw new Error('Sign-in expired. Ask your assistant to reopen Telegram sign-in.');
    }

    if (!response.ok) {
      throw new Error('Could not save your session. Check access to the system credential store.');
    }
  }

  function abortConnection() {
    const reason = new DOMException('Telegram connection cancelled.', 'AbortError');

    abortControllerRef.current?.abort(reason);
    abortControllerRef.current = null;
    passwordRequestRef.current?.reject(reason);
    passwordRequestRef.current = null;
  }

  async function destroyClient() {
    abortConnection();
    const client = clientRef.current;

    clientRef.current = null;
    await client?.destroy();
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <ConnectHeader />
        <section className={styles.card}>
          <h1 className={styles.title}>Connect your Telegram</h1>
          <p className={styles.subtitle}>Use your own Telegram API ID and API hash to sign in on this computer.</p>

          {step === 'credentials' && (
            <form className={styles.form} onSubmit={submitCredentials}>
              <p className={styles.formIntro}>
                Get your Telegram app credentials from{' '}
                <a href="https://my.telegram.org/apps" rel="noreferrer" target="_blank">
                  my.telegram.org/apps
                </a>
                . Keep them private and enter them only here.
              </p>

              <label className={styles.field}>
                <span className={styles.label}>API ID</span>
                <input
                  className={styles.input}
                  inputMode="numeric"
                  name="apiId"
                  placeholder="20420042"
                  required
                  value={apiId}
                  onChange={(event) => setApiId(event.target.value)}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>API hash</span>
                <input
                  className={styles.input}
                  autoComplete="off"
                  name="apiHash"
                  type="password"
                  placeholder="32 characters"
                  required
                  value={apiHash}
                  onChange={(event) => setApiHash(event.target.value)}
                />
              </label>

              <button className={styles.button} disabled={loading || !apiId.trim() || !apiHash.trim()} type="submit">
                {loading && <span className={styles.spinner} />}
                {loading ? 'Connecting…' : 'Continue with QR code'}
              </button>
            </form>
          )}

          {step === 'qr' && (
            <div className={styles.qrStep}>
              <ol className={styles.qrInstructions}>
                <li>Open Telegram on your phone</li>
                <li>Go to Settings → Devices → Add Device</li>
                <li>Scan this QR code to confirm login</li>
              </ol>

              <div className={styles.qrBlock}>
                <div className={styles.qrFrame}>
                  {qrUrl ? <QrCode value={qrUrl} /> : <span className={styles.qrLoading}>Creating QR code…</span>}
                </div>

                <p className={styles.qrStatus}>
                  {qrScanned
                    ? 'QR code scanned. Confirm the login in Telegram.'
                    : `QR code expires in ${formatCountdown(qrExpiresAt, now)}`}
                </p>
              </div>
            </div>
          )}

          {step === 'password' && (
            <form className={styles.form} onSubmit={submitPassword}>
              <p className={styles.formIntro}>
                QR code confirmed. This account has Telegram two-step verification enabled.
              </p>
              <label className={styles.field}>
                <span className={styles.label}>Telegram password</span>
                <input
                  className={styles.input}
                  autoComplete="current-password"
                  autoFocus
                  name="password"
                  required
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <button className={styles.button} disabled={loading} type="submit">
                {loading ? 'Checking…' : 'Continue'}
              </button>
            </form>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </section>

        <p className={styles.footer}>Your session is saved in the credential store on this computer.</p>
      </div>
    </main>
  );
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function formatCountdown(expiresAt: Date | null, now: number): string {
  const seconds = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - now) / 1000)) : 0;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

function getErrorMessage(error: unknown): string {
  if (tl.RpcError.is(error)) {
    const messages: Partial<Record<string, string>> = {
      API_ID_INVALID: 'Telegram rejected this API ID or API hash.',
      PASSWORD_HASH_INVALID: 'The two-step verification password is invalid.',
    };

    return messages[error.text] ?? `Telegram returned ${error.text}.`;
  }

  return error instanceof Error ? error.message : 'Telegram authorization failed.';
}
