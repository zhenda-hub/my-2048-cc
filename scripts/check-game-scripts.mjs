#!/usr/bin/env node
/**
 * 检查 public/games 下的静态脚本语法（这些文件 vue-tsc 完全管不到）。
 *
 * 覆盖两类：
 *   - *.html 里的内联 <script>（跳过外部 src= 与 importmap/json）
 *   - 同目录树下的 *.js / *.mjs（长征的 game.js 就是外链文件）
 * vendor/ 一律跳过（three.js 第三方构建，没必要也不该改）。
 *
 * 用 --input-type=module 走 stdin，所以 import / export 语法也照检。
 * 输出里给的行号已按文件内偏移补齐，对得上原始文件。
 *
 * 用法：node scripts/check-game-scripts.mjs [目录，默认 public/games]
 * 退出码：0 全通过，1 有语法错。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.argv[2] || 'public/games';
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'vendor') continue;                 // 第三方构建，别动
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|js|mjs)$/.test(e.name)) files.push(p);
  }
})(root);

const fail = [];
/** @param {string} code  @param {string} label 文件:段  @param {number} pad 行号补偿 */
function check(code, label, pad = 0) {
  if (!code.trim()) return;
  const r = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: '\n'.repeat(pad) + code, encoding: 'utf8',
  });
  if (r.status !== 0) {
    const msg = (r.stderr || '').split('\n').filter((l) => l.trim()).slice(0, 6).join('\n  ');
    fail.push(`${label}\n  ${msg}`);
  }
}

let blocks = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) {
    for (const m of src.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1];
      if (/\bsrc=/.test(attrs) || /type="(?:importmap|application\/json)"/.test(attrs)) continue;
      const offset = m.index + m[0].indexOf('>') + 1;   // 脚本内容在文件里的起点
      const pad = (src.slice(0, offset).match(/\n/g) || []).length;
      blocks++;
      check(m[2], `${f} (内联 script #${blocks})`, pad);
    }
  } else {
    blocks++;
    check(src, f);
  }
}

if (fail.length) {
  console.error(`✗ 语法检查失败 ${fail.length} 处：\n\n  ${fail.join('\n\n  ')}\n`);
  process.exit(1);
}
console.log(`✓ 静态脚本语法 OK（${files.length} 个文件 / ${blocks} 段脚本）`);
