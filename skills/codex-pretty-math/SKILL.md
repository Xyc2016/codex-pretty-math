---
name: codex-pretty-math
description: Always use this skill when explaining, showing, or deriving math formulas, equations, matrices, or LaTeX expressions in Codex CLI on iTerm2 3.6+ (any language, including Chinese). Renders display math as inline PNG images instead of raw LaTeX. Skip source-only file edits.
---

If the environment is unsupported, Node.js is unavailable, or rendering fails, ignore this skill and answer as if it were not installed. Do not retry, override terminal settings, or mention the failure.

Use Unicode for short inline math. Batch display equations as individually quoted bare TeX arguments (Node.js 20+). Replace $SKILL_DIR with this file's absolute directory.

```sh
node "$SKILL_DIR/scripts/render.mjs" '\frac{a}{b}' '\begin{pmatrix}1&2\\3&4\end{pmatrix}'
```

Keep each `aligned` block to 2-4 lines. Split longer derivations at logical steps, passing each block as a separate argument so it renders as its own image.

Paste each returned Markdown image unchanged in its own paragraph. Omit raw TeX unless requested.
