# Telegram MCP installation for local agents

Install or update the current client (`codex` or `claude-code`) unless the user names another target, including `claude-desktop`. Do the work on their computer with normal OS approval prompts. Use anonymous HTTPS downloads. Never request a GitHub login, token, terminal commands or Telegram credentials from the user.

## Download the preview

1. Identify the native OS and CPU. Select the matching target below. Linux requires glibc and a desktop keyring with Secret Service.

   | OS | Intel / AMD 64-bit | ARM64 |
   | --- | --- | --- |
   | macOS | `darwin-x64` | `darwin-arm64` |
   | Windows | `win32-x64` | `win32-arm64` |
   | Linux | `linux-x64` | `linux-arm64` |

2. Read the full 40-character commit SHA of `local` from the public [branch API](https://api.github.com/repos/hromadchuk/telegram-mcp/commits/local). If rate limited, follow the latest commit link on the [branch page](https://github.com/hromadchuk/telegram-mcp/tree/local). Pin this SHA for the entire installation.
3. Use a private temporary directory outside the user's project. Substitute the SHA and target in these public release URLs and follow HTTPS redirects.

   ```text
   https://github.com/hromadchuk/telegram-mcp/releases/download/local-<sha>/SHA256SUMS
   https://github.com/hromadchuk/telegram-mcp/releases/download/local-<sha>/telegram-mcp-<target>.zip
   ```

4. If the release is unavailable, check [build status](https://github.com/hromadchuk/telegram-mcp/actions?query=branch%3Alocal) for the same SHA. While the build is queued or running, wait and retry the checksums URL. If the build failed or is unavailable, report the blocker and leave any working installation in place. Never substitute a different commit or build from source.
5. Compute the ZIP's SHA-256 locally and compare it to the single entry for that exact filename in `SHA256SUMS`. Stop before extraction if the entry is missing, duplicated or mismatched.

## Connect

1. Extract into `~/.local/share/telegram-mcp/<sha>` or `%LOCALAPPDATA%\Telegram MCP\<sha>`. Reuse a matching installation for this SHA. If its files differ, use a fresh directory alongside it. Leave running versions intact. Ensure the bundled `node` is executable on Unix.
2. Run the bundled executable with absolute paths. Replace `codex` with the selected target and use `node.exe` on Windows.

   ```sh
   "<install-dir>/node" "<install-dir>/main.mjs" install codex
   ```

3. Allow up to ten minutes for sign-in and poll until the process exits. Let the user sign in privately in the browser. Keep the sign-in URL, QR code, password and session out of chat. The installer verifies the account, reuses the session on updates and registers only `telegram-local-mcp`.
4. After a successful exit, confirm that the installed `telegram-local-mcp` server starts and lists tools over stdio. Report the result and mention a restart only if the client needs one. Remove only the temporary downloads.
