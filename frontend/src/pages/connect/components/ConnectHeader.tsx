import telegramMcpLogo from '@/assets/logos/telegram-mcp.svg';

import styles from '../ConnectPage.module.css';

export function ConnectHeader() {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>
        <img alt="" className={styles.brandMark} src={telegramMcpLogo} />
        Telegram MCP
      </span>
      <span>Local sign-in</span>
    </header>
  );
}
