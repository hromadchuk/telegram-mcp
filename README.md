<p align="center">
  <img src="frontend/src/assets/logos/telegram-mcp.svg" width="72" alt="Telegram MCP logo" />
</p>

# Telegram MCP

Use Telegram from your AI assistant.

Telegram MCP connects your personal Telegram account to AI assistants that support local [MCP](https://modelcontextprotocol.io/) servers, including Codex and Claude. Once connected, your assistant can search chats, read and send messages, work with files and media, and more.

Powered by [mtcute](https://mtcute.dev/), a modern TypeScript library for the Telegram MTProto API.

## Connect on this computer

Paste this prompt into your AI assistant. It needs permission to run commands on your computer.

```text
Install or update Telegram MCP for this app using INSTALL.md at https://github.com/hromadchuk/telegram-mcp and verify the local connection.
```

Your assistant downloads the [latest stable release](https://github.com/hromadchuk/telegram-mcp/releases/latest) for your computer and verifies it. You can install it without a GitHub account, Git or Node.js.

Approve the installation if prompted. On first use, enter your own [Telegram API ID and API hash](https://my.telegram.org/apps) on the local sign-in page that opens in your browser. Scan the QR code in Telegram and enter your two-step verification password if requested. Keep these details out of chat.

On macOS, Windows and Linux desktops, `telegram-local-mcp` starts automatically and saves your session in the system credential store. Linux requires Secret Service. Your assistant receives the tool results you request.

## What it can do

- Browse chats, contacts, and message history
- Search, send, edit, and delete messages
- Send photos, files, and albums
- Download media
- Check Telegram Stars and gifts
- Call almost any Telegram API method directly — not just the built-in tools

## Security

To help keep your account safe, we do not allow the following methods:

- All `auth.*` methods
- `account.changePhone`
- `account.deleteAccount`
- `account.resetAuthorization`
- `account.resetWebAuthorization`
- `account.resetWebAuthorizations`
- `account.updatePasswordSettings`
