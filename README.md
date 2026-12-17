# Codex Pretty Math

Render LaTeX formulas directly in Codex CLI on iTerm2 3.6+ with Node.js 20+. Rendering is offline and requires no configuration.

![Codex CLI displaying scaled dot-product attention in iTerm2 with a dark background](assets/attention-dark.png)

## Install

```sh
npx skills add Xyc2016/codex-pretty-math -a codex -g
```

Start a new Codex CLI session and try the prompt from the first screenshot: "Show me the attention formula from *Attention Is All You Need*."

## Light and dark backgrounds

Codex Pretty Math automatically chooses a formula color based on the background reported by iTerm2. Here's the normal distribution on a white background:

![Codex CLI explaining the normal distribution's probability density function in iTerm2 with a light background](assets/normal-distribution-light.png)

## How it works

Before loading dependencies, the renderer checks TERM_PROGRAM and TERM_PROGRAM_VERSION and skips desktop sessions marked by CODEX_APP_TOOLS_PIPE_PATH or CODEX_APP_RUNTIME_CLI_PATH. On unsupported environments it exits with code 2, and the agent answers as if the skill were not installed. No npm install, TeX installation or network access is needed:

```sh
node skills/codex-pretty-math/scripts/render.mjs '\int_0^1 x^2\,dx=\frac13'
```

The renderer prints a Markdown link to a local PNG, which Codex displays inline. It reads iTerm2's `COLORFGBG` setting to choose near-white (`15;0`), black (`0;15`), or berry pink (any other value or no value). After switching themes, you may need to start a new terminal session.

## Development

Edit [render.mjs](skills/codex-pretty-math/scripts/render.mjs) directly. No build step. The renderer supports TeX base, AMS and newcommand, not arbitrary LaTeX packages.

To audit the four upstream files, run from the repository root. The local vendor/package.json only selects ES module loading. The checks compare bytes against the locked npm packages before running the renderer.

```sh
npm ci --ignore-scripts
npm run verify
npm test
```

## Keeping formulas in chat history

> [!NOTE]
> Each PNG keeps the formula color chosen when it was rendered. If you open the conversation in the ChatGPT app, switch terminals, or change your background color, existing formulas won't adapt and may be hard to read. Ask Codex to render them again in iTerm2 with your current theme.

> [!IMPORTANT]
> Keep `~/.local/share/codex-pretty-math/` if you want formulas to remain visible in past Codex conversations. Messages link to local PNG files. Deleting a dated folder (`YYYY-MM-DD`) breaks every link to the images in that folder.

## Switching terminal themes

Codex CLI reuses a background `codex app-server` daemon that inherits `COLORFGBG` from the terminal where it was first started. If you switch iTerm2 between light and dark themes, restart the daemon from a terminal using the new theme before starting a new Codex session:

```sh
codex app-server daemon restart
```

Because previously rendered formulas keep their original color and switching themes requires restarting the daemon, it is best not to change your terminal background color frequently.
