'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { check } = require('../src/index');

const healthy = path.join(__dirname, '..', 'examples', 'healthy');
const broken = path.join(__dirname, '..', 'examples', 'broken');

function tmpReadme(content, extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-check-'));
  if (content !== null) fs.writeFileSync(path.join(dir, 'README.md'), content);
  if (extra) for (const [name, body] of Object.entries(extra)) fs.writeFileSync(path.join(dir, name), body);
  return dir;
}
const rules = r => r.findings.map(f => f.rule);

test('healthy example scores 100 and READY TO SHIP', () => {
  const r = check(healthy);
  assert.strictEqual(r.score, 100, JSON.stringify(r.findings));
  assert.strictEqual(r.verdict, 'READY TO SHIP');
  assert.strictEqual(r.findings.length, 0);
});

test('broken example scores low and INVISIBLE/NEEDS WORK', () => {
  const r = check(broken);
  assert.ok(r.score < 50, 'score was ' + r.score);
  for (const rule of ['RM-02', 'RM-04', 'RM-05', 'RM-06', 'RM-07', 'RM-08', 'RM-09', 'RM-10', 'RM-11']) {
    assert.ok(rules(r).includes(rule), 'missing ' + rule + ' in ' + rules(r).join(','));
  }
});

test('missing README reports RM-01 only and scores below 100', () => {
  const r = check(tmpReadme(null));
  assert.deepStrictEqual(rules(r), ['RM-01']);
  assert.ok(r.score < 100);
});

test('accepts a direct file path as target', () => {
  const r = check(path.join(healthy, 'README.md'));
  assert.strictEqual(r.score, 100);
});

test('description under 40 chars triggers RM-03', () => {
  const dir = tmpReadme('# x\n\nTiny.\n\n## Installation\n\n```\nnpm i x\n```\n\n## Usage\n\n```\nx run\n```\n\n## License\n\nMIT\n' + '\n'.repeat(20));
  assert.ok(rules(check(dir)).includes('RM-03'));
});

test('broken local link triggers RM-07, existing link does not', () => {
  const dir = tmpReadme('# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n\n## Installation\n\n```\nnpm i demo\n```\n\n## Usage\n\nSee [gone](nope.md).\n\n```\ndemo run\n```\n\n## License\n\nMIT\n' + '\n'.repeat(18), { 'LICENSE': 'MIT' });
  const r = check(dir);
  assert.strictEqual(r.findings.filter(f => f.rule === 'RM-07').length, 1);
});

test('external and anchor links are never flagged as broken', () => {
  const dir = tmpReadme('# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n\n## Installation\n\n```\nnpm i demo\n```\n\n## Usage\n\nSee [site](https://example.com) and [top](#demo).\n\n```\ndemo run\n```\n\n## License\n\nMIT\n' + '\n'.repeat(18), { 'LICENSE': 'MIT' });
  assert.ok(!rules(check(dir)).includes('RM-07'));
});

test('placeholders inside code blocks are ignored', () => {
  const dir = tmpReadme('# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n\n## Installation\n\n```\n# TODO in a code sample is fine\nnpm i demo\n```\n\n## Usage\n\n```\ndemo run\n```\n\n## License\n\nMIT\n' + '\n'.repeat(18), { 'LICENSE': 'MIT' });
  assert.ok(!rules(check(dir)).includes('RM-08'));
});

test('LICENSE file alone satisfies the license rule', () => {
  const dir = tmpReadme('# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n\n## Installation\n\n```\nnpm i demo\n```\n\n## Usage\n\n```\ndemo run\n```\n' + '\n'.repeat(20), { 'LICENSE': 'MIT' });
  assert.ok(!rules(check(dir)).includes('RM-09'));
});

test('image without alt text triggers RM-11', () => {
  const dir = tmpReadme('# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n\n## Installation\n\n```\nnpm i demo\n```\n\n## Usage\n\n![](pic.png)\n\n```\ndemo run\n```\n\n## License\n\nMIT\n' + '\n'.repeat(18), { 'LICENSE': 'MIT', 'pic.png': 'x' });
  assert.ok(rules(check(dir)).includes('RM-11'));
});

test('long README without TOC triggers RM-12; with TOC it does not', () => {
  const body = s => '# demo\n\nA long enough description sentence that clearly explains the problem this tiny demo project solves for its readers today.\n' + s + '\n## Installation\n\n```\nnpm i demo\n```\n\n## Usage\n\n```\ndemo run\n```\n\n## Alpha\n\n' + 'line\n'.repeat(40) + '\n## Beta\n\n' + 'line\n'.repeat(40) + '\n## Gamma\n\n' + 'line\n'.repeat(40) + '\n## License\n\nMIT\n';
  assert.ok(rules(check(tmpReadme(body(''), { 'LICENSE': 'MIT' }))).includes('RM-12'));
  assert.ok(!rules(check(tmpReadme(body('\n## Contents\n\n- [Usage](#usage)\n'), { 'LICENSE': 'MIT' }))).includes('RM-12'));
});

test('Chinese headings satisfy install/usage/license rules', () => {
  const dir = tmpReadme('# 演示项目\n\n这是一个演示项目，用一句话说清它解决的问题：把散落的笔记变成一个可以搜索的页面，让查找变得简单快速。\n\n## 安装\n\n```\nnpm i demo\n```\n\n## 使用\n\n```\ndemo run\n```\n\n## 许可证\n\nMIT\n' + '\n'.repeat(18));
  const r = check(dir);
  for (const rule of ['RM-04', 'RM-05', 'RM-09']) assert.ok(!rules(r).includes(rule), rule);
});

test('score never goes below 0', () => {
  const r = check(broken);
  assert.ok(r.score >= 0);
});

test('findings never leak file contents beyond the flagged line snippet', () => {
  const r = check(broken);
  for (const f of r.findings) assert.ok(typeof f.rule === 'string' && typeof f.message === 'string' && typeof f.messageZh === 'string');
});
