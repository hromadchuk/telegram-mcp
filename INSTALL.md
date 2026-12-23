# Telegram MCP installation for local agents

Install or update the current client (`codex` or `claude-code`) unless the user names another target, including `claude-desktop`. Do the work on their computer with normal OS approval prompts. Use anonymous HTTPS downloads. Never request a GitHub login, token, terminal commands or Telegram credentials from the user.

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
2. Run the bundled executable with absolute paths. Replace `codex` with the selected target and use `node.exe` on Windows.

   ```sh
   "<install-dir>/node" "<install-dir>/main.mjs" install codex
   ```

3. Allow up to ten minutes for sign-in and poll until the process exits. Let the user sign in privately in the browser. Keep the sign-in URL, QR code, password and session out of chat. The installer verifies the account, reuses the session on updates and registers only `telegram-local-mcp`.
4. After a successful exit, verify that the installed server reports `telegram-local-mcp` and the selected version (without the leading `v`) during initialization and lists tools over stdio. Report the result and mention a restart only if the client needs one. Remove only the temporary downloads.
