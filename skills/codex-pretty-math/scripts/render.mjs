import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const { TERM_PROGRAM, TERM_PROGRAM_VERSION = '', COLORFGBG } = process.env;
const version = TERM_PROGRAM_VERSION.match(/^(\d+)\.(\d+)(?:\.\d+)?$/);
const [major, minor] = version ? version.slice(1).map(Number) : [0, 0];
// The desktop app can inherit iTerm2's environment when launched from a shell.
const desktop = process.env.CODEX_APP_TOOLS_PIPE_PATH || process.env.CODEX_APP_RUNTIME_CLI_PATH;
if (desktop || TERM_PROGRAM !== 'iTerm.app' || major < 3 || (major === 3 && minor < 6)) {
  console.error('codex-pretty-math: requires iTerm2 3.6 or later.');
  process.exit(2);
}

const { Resvg, initWasm } = await import('../vendor/index.mjs');
const color = COLORFGBG === '15;0' ? '#F5F5F5' : COLORFGBG === '0;15' ? '#000000' : '#EB1977';
const now = new Date();
const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map(n => String(n).padStart(2, '0')).join('-');
const dir = join(homedir(), '.local', 'share', 'codex-pretty-math', day);

async function initialize(wasm) {
  globalThis.MathJax = {
    startup: {
      typeset: false,
      ready() {
        // Override the combined component's autoload and undefined-command defaults.
        MathJax.config.tex.packages = ['base', 'ams', 'newcommand'];
        MathJax.startup.defaultReady();
      }
    },
    loader: {
      load: ['adaptors/liteDOM'],
      require(path) {
        if (path.endsWith('/adaptors/liteDOM.js')) return import('../vendor/liteDOM.js');
        throw Error('Unexpected MathJax module: ' + path);
      }
    },
    options: { enableEnrichment: false, enableSpeech: false },
    tex: { formatError: (_, error) => { throw error; } },
    svg: { fontCache: 'none' }
  };
  await import('../vendor/tex-mml-svg-mathjax-tex.js');
  await MathJax.startup.promise;
  await initWasm(wasm);
}

function render(tex) {
  const adaptor = MathJax.startup.adaptor;
  const svg = adaptor.firstChild(MathJax.tex2svg(tex, { display: true }));
  if (adaptor.kind(svg) !== 'svg' || adaptor.tags(svg, 'text').length)
    throw Error('Unsupported glyph or invalid TeX');
  const [x,y,w,h] = adaptor.getAttribute(svg, 'viewBox').split(/\s+/).map(Number);
  if (!(w > 0 && h > 0)) throw Error('Empty formula');
  // MathJax uses 1000 units/em. Leave a small margin for glyph overhangs.
  const scale = Math.min(0.042, 752 / w, 368 / h);
  const height = Math.ceil(h * scale) + 16;
  let width = Math.ceil(w * scale) + 16;
  // Codex allows 768px instead of 480px for previews at least 2:1.
  if (width > 480) width = Math.max(width, 2 * height);
  const box = [x + (w - width / scale) / 2, y + (h - height / scale) / 2,
    width / scale, height / scale];
  adaptor.setAttribute(svg, 'viewBox', box.join(' '));
  adaptor.setAttribute(svg, 'width', String(width));
  adaptor.setAttribute(svg, 'height', String(height));
  adaptor.setAttribute(svg, 'color', color);
  const renderer = new Resvg(adaptor.outerHTML(svg));
  const image = renderer.render();
  try {
    return image.asPng();
  } finally {
    image.free();
    renderer.free();
  }
}

try {
  const formulas = process.argv.slice(2);
  if (!formulas.length) throw Error('Usage: node render.mjs <TeX> [<TeX> ...]');
  mkdirSync(dir, {recursive: true, mode: 0o700});
  const vendor = new URL('../vendor/', import.meta.url);
  const wasm = readFileSync(new URL('index_bg.wasm', vendor));
  const hash = createHash('sha256').update(wasm).update(readFileSync(new URL(import.meta.url)));
  for (const file of ['index.mjs', 'liteDOM.js', 'tex-mml-svg-mathjax-tex.js'])
    hash.update(readFileSync(new URL(file, vendor)));
  hash.update(color);
  let ready;
  for (const tex of formulas) {
    const key = hash.copy().update(tex).digest('hex').slice(0, 16);
    const path = join(dir, key + '.png');
    if (!existsSync(path)) {
      ready ??= initialize(wasm);
      await ready;
      const tmp = path + '.' + process.pid;
      writeFileSync(tmp, render(tex), { mode: 0o600, flag: 'wx' });
      renameSync(tmp, path);
    }
    console.log('![formula](' + path + ')');
  }
} catch (error) {
  console.error('codex-pretty-math:', error.message || String(error));
  process.exitCode = 1;
}
