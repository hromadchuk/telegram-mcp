# Telegram MCP installation for local agents

Identify the app hosting this chat and configure only that app unless the user names another target. Run commands on the user's computer with normal OS approvals. If local execution or local MCP over stdio is unavailable, explain the limitation before downloading anything. Use anonymous HTTPS downloads. Never request a GitHub login, token, terminal commands or Telegram credentials from the user.

## Download the latest stable release

1. Identify the native OS and CPU. Select the matching target below. Linux requires glibc and a desktop keyring with Secret Service.

   | OS | Intel / AMD 64-bit | ARM64 |
   | --- | --- | --- |
   | macOS | `darwin-x64` | `darwin-arm64` |
   | Windows | `win32-x64` | `win32-arm64` |
   | Linux | `linux-x64` | `linux-arm64` |

2. Follow the [latest release](https://github.com/hromadchuk/telegram-mcp/releases/latest) redirect to `/releases/tag/<tag>`. Use that exact tag (for example, `v0.2.0`) throughout the installation. Only accept tags matching `^v[0-9]+\.[0-9]+\.[0-9]+$`.
3. Use a private temporary directory outside the user's project. Substitute the tag and target in these public release URLs and follow HTTPS redirects.

   ```text
   https://github.com/hromadchuk/telegram-mcp/releases/download/<tag>/SHA256SUMS
   https://github.com/hromadchuk/telegram-mcp/releases/download/<tag>/telegram-mcp-<target>.zip
   ```

4. If no stable release is available yet, check [build status](https://github.com/hromadchuk/telegram-mcp/actions/workflows/release.yml). If the first release is building, wait and retry. If the release or a required file is unavailable, report the blocker and leave any working installation in place. Never substitute a prerelease or build from source.
5. Compute the ZIP's SHA-256 locally and compare it to the single entry for that exact filename in `SHA256SUMS`. Stop before extraction if the entry is missing, duplicated or mismatched.

## Connect

1. Extract into `~/.local/share/telegram-mcp/<tag>` or `%LOCALAPPDATA%\Telegram MCP\<tag>`. Reuse a matching installation for this tag. If its files differ, use a fresh directory alongside it. Leave running versions intact. Ensure the bundled `node` is executable on Unix.
2. Use absolute paths and the bundled `node` (`node.exe` on Windows). Choose the setup method for the target app.

   - For Codex, Claude Code or Claude Desktop, run `"<install-dir>/node" "<install-dir>/main.mjs" install <target>` with `codex`, `claude-code` or `claude-desktop` respectively. Wait for a successful exit. The installer verifies the account and registers the server.
   - For other local MCP clients, start `"<install-dir>/node" "<install-dir>/main.mjs" serve` over stdio and call `get_me` to verify sign-in privately. Once verified, use the app's documented MCP settings to register or update `telegram-local-mcp` with that same command and arguments. Preserve all other servers.

3. Allow up to ten minutes for browser sign-in. Updates reuse the saved session. Keep the sign-in URL, QR code, password, session and account details out of chat.
4. Verify that the installed server reports `telegram-local-mcp` and the selected version (without the leading `v`) during initialization and lists tools over stdio. Report the result and mention a restart only if the client needs one. Remove only the temporary downloads.
