# Contributing to Tidepool

Thanks for your interest in contributing to **Tidepool** (Obsidian plugin ID: `source-workbench`).

## Development setup

- **Requirements**: Node.js `>= 22.13.0` and npm.
- Install dependencies:

  ```sh
  npm ci
  ```

- Run the full verification suite before opening a pull request:

  ```sh
  npm run lint
  npm run verify
  ```

## Project structure

- `src/core/` — Pure storage, XML/HTML parsing, clipping, annotations, subtitles, AI protocols, reading cards, Wiki fusion, discovery, and GitHub teardown engines (framework-free and unit-tested in Vitest).
- `src/plugin/` — Obsidian host integration, HTTP transport, isolated pool store, Vault note store, and optional `yt-dlp` / Claudian bridges.
- `src/ui/` — Native Obsidian workbench, immersive reader, onboarding, and CSS (`styles.css`).
- `src/server/` — Optional self-hosted companion collector service.
- `tests/` — Vitest unit and integration tests.

## Pull request guidelines

- Keep **Stream vs. Vault isolation** intact: raw feeds and clips belong in the reading pool; only clean native Markdown + YAML provenance should be written into the user's Vault.
- Do not use `.innerHTML` / `.outerHTML` / `.insertAdjacentHTML`, hardcoded `.obsidian` paths, or static `.style.*` assignments in plugin code.
- Keep `npm run lint` (`eslint-plugin-obsidianmd --max-warnings 0`) and `npm run verify` green, and include tests for behavioral changes.
- Never commit API keys, private RSS URLs, tokens, or personal vault paths.

## Reporting issues

Please open an issue on [GitHub Issues](https://github.com/wangkefan0309-ui/tidepool/issues) with your Obsidian version, OS, steps to reproduce, and any console error messages (with credentials and private feed URLs redacted).
