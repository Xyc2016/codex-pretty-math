# Codex Pretty Math

Render LaTeX formulas directly in Codex CLI on iTerm2 3.6+ with Node.js 20+. Rendering is offline and requires no configuration.

![Codex CLI displaying scaled dot-product attention in iTerm2 with a dark background](assets/attention-dark.png)

## Install

```sh
npx skills add Xyc2016/codex-pretty-math -a codex -g
```

Start a new Codex CLI session and ask: "Show me the attention formula from Attention Is All You Need."

![Codex CLI explaining the normal distribution's probability density function in iTerm2 with a light background](assets/normal-distribution-light.png)

## How it works

Before loading dependencies, the renderer checks TERM_PROGRAM and TERM_PROGRAM_VERSION and skips desktop sessions marked by CODEX_APP_TOOLS_PIPE_PATH or CODEX_APP_RUNTIME_CLI_PATH. On unsupported environments it exits with code 2, and the agent answers as if the skill were not installed. No npm install, TeX installation or network access is needed:

```sh
node skills/codex-pretty-math/scripts/render.mjs '\int_0^1 x^2\,dx=\frac13'
```

It prints Markdown, not terminal escape sequences. Codex displays the local PNG. Images are stored in `~/.local/share/codex-pretty-math/YYYY-MM-DD/` by local date. Identical renders reuse the same file within a day. Removing an old directory breaks links for that day only. COLORFGBG selects near-white (15;0), black (0;15), or berry pink (other). A theme change may require a new terminal session.

## Development

Edit [render.mjs](skills/codex-pretty-math/scripts/render.mjs) directly. No build step. The renderer supports TeX base, AMS and newcommand, not arbitrary LaTeX packages.

To audit the four upstream files, run from the repository root. The local vendor/package.json only selects ES module loading. The checks compare bytes against the locked npm packages before running the renderer.

```sh
npm ci --ignore-scripts
npm run verify
npm test
```
