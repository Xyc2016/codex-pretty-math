import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { PNG } from 'pngjs';

test('vendor files match npm originals', () => {
  for (const source of [
    '@mathjax/mathjax-tex-font/tex-mml-svg-mathjax-tex.js',
    '@mathjax/src/bundle/adaptors/liteDOM.js',
    '@resvg/resvg-wasm/index.mjs',
    '@resvg/resvg-wasm/index_bg.wasm'
  ]) {
    const original = readFileSync('node_modules/' + source);
    assert.ok(original.equals(readFileSync('skills/codex-pretty-math/vendor/' + source.split('/').pop())), source);
  }
});

test('unsupported environments exit before loading dependencies or writing files', t => {
  const home = mkdtempSync('/tmp/codex-pretty-math-');
  t.after(() => rmSync(home, { recursive: true, force: true }));
  cpSync('skills/codex-pretty-math/scripts/render.mjs', home + '/render.mjs');
  for (const [program, version, markers] of [
    [undefined, undefined], ['Apple_Terminal', '5.0'], ['iTerm.app', undefined],
    ['iTerm.app', '3.invalid'], ['iTerm.app', '3.5.99'],
    ['iTerm.app', '3.7.6', { CODEX_APP_TOOLS_PIPE_PATH: '/tmp/app.pipe' }],
    ['iTerm.app', '3.7.6', { CODEX_APP_RUNTIME_CLI_PATH: '/tmp/codex' }]
  ]) {
    const result = spawnSync(process.execPath, ['render.mjs', 'x'], {
      cwd: home, encoding: 'utf8',
      env: { HOME: home, TERM_PROGRAM: program, TERM_PROGRAM_VERSION: version, ...markers }
    });
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /iTerm2/);
    assert.equal(existsSync(home + '/.local'), false);
  }
});

test('standalone bundle: colors, layout, cache, errors', t => {
  const home = mkdtempSync('/tmp/codex-pretty-math-');
  t.after(() => rmSync(home, { recursive: true, force: true }));
  cpSync('skills/codex-pretty-math/scripts', home + '/scripts', { recursive: true });
  cpSync('skills/codex-pretty-math/vendor', home + '/vendor', { recursive: true });
  const run = (color, ...args) => execFileSync(process.execPath, ['scripts/render.mjs', ...args], {
    cwd: home, encoding: 'utf8', stdio: 'pipe',
    env: { HOME: home, COLORFGBG: color, TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.6.0' }
  }).trim().split('\n');
  const tex = String.raw`\begin{pmatrix}1&2\\3&4\end{pmatrix}`;
  for (const [color, expected] of [['15;0','f5f5f5'],['0;15','000000'],[undefined,'eb1977'],['bad','eb1977']]) {
    const lines = run(color, tex, 'a+'.repeat(15)+'b');
    assert.equal(lines.length, 2);
    for (const line of lines) {
      const path = line.match(/^!\[formula\]\((.*)\)$/)[1];
      assert.match(path.slice(home.length), /^\/\.local\/share\/codex-pretty-math\/\d{4}-\d{2}-\d{2}\/[a-f0-9]{64}\.png$/);
      const {width,height,data} = PNG.sync.read(readFileSync(path));
      assert.ok(width <= 768 && height <= 384 && (width <= 480 || width >= height*2));
      assert.equal(data[3],0);
      const pixel = data.findIndex((v,i) => i%4===3 && v===255);
      assert.ok(pixel > 0);
      assert.equal(data.subarray(pixel-3,pixel).toString('hex'),expected);
    }
    assert.equal(run(color,tex)[0],lines[0]);
  }
  assert.throws(() => run('15;0', String.raw`\notacommand`), /codex-pretty-math:/);
});
