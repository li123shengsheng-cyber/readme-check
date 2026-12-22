'use strict';
const fs = require('fs');
const path = require('path');

const README_NAMES = ['README.md', 'README.markdown', 'README', 'readme.md', 'Readme.md'];

const RULES = {
  'RM-01': { severity: 'high', en: 'No README found at the project root — visitors and search engines see an empty landing page', zh: '项目根目录没有 README——访客和搜索引擎看到的是一张空着的落地页' },
  'RM-02': { severity: 'high', en: 'No H1 title (# ...) — the project name is not the first thing a visitor reads', zh: '没有一级标题（# ...）——项目名不是访客读到的第一行' },
  'RM-03': { severity: 'high', en: 'No real description after the title (under 40 characters before the next heading) — say what problem this solves, in one or two sentences', zh: '标题下面没有真正的简介（到下一个标题前不足 40 字）——用一两句话说清它解决什么问题' },
  'RM-04': { severity: 'high', en: 'No installation section (Install / Installation / Setup / Getting Started / 安装) — people cannot try what they cannot install', zh: '没有安装章节（Install / Installation / Setup / Getting Started / 安装）——装不上就没人能试用' },
  'RM-05': { severity: 'high', en: 'No usage section (Usage / Example / Quick Start / 使用 / 用法) — readers know what it is but not how to use it', zh: '没有用法章节（Usage / Example / Quick Start / 使用 / 用法）——读者知道它是什么，却不知道怎么用' },
  'RM-06': { severity: 'medium', en: 'No fenced code block anywhere — one copy-pasteable example beats three paragraphs of explanation', zh: '全文没有一个代码块——一个能直接复制的示例胜过三段文字说明' },
  'RM-07': { severity: 'medium', en: 'Local link or image target does not exist on disk (or the link is empty) — a broken first click', zh: '本地链接或图片指向的文件不存在（或链接为空）——第一次点击就扑空' },
  'RM-08': { severity: 'medium', en: 'Placeholder text left in the README (TODO / TBD / Lorem ipsum / Coming soon / 待补充 ...) — it reads as unfinished', zh: 'README 里留着占位符（TODO / TBD / Lorem ipsum / Coming soon / 待补充 等）——看起来像半成品' },
  'RM-09': { severity: 'medium', en: 'No License section in the README and no LICENSE file at the root — legally, nobody may reuse this code', zh: 'README 里没有 License 章节、根目录也没有 LICENSE 文件——法律上没人敢复用这份代码' },
  'RM-10': { severity: 'medium', en: 'README is very short (under 30 lines) — not enough to answer: what, why, how to install, how to use', zh: 'README 太短（不足 30 行）——答不完四个问题：是什么、为什么、怎么装、怎么用' },
  'RM-11': { severity: 'low', en: 'Image has no alt text (![](...)) — screen readers and broken-image fallbacks show nothing', zh: '图片没有 alt 文本（![](...)）——读屏软件和图片加载失败时什么都不显示' },
  'RM-12': { severity: 'low', en: 'Long README (120+ lines, 5+ sections) with no table of contents — readers cannot jump to the part they need', zh: '长 README（120 行以上、5 个以上章节）却没有目录——读者没法直接跳到需要的部分' },
};
const DEDUCT = { high: 12, medium: 6, low: 3 };
const CAPS = { 'RM-07': 18, 'RM-08': 12, 'RM-11': 9 };

function findReadme(root) {
  for (const name of README_NAMES) {
    const p = path.join(root, name);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  }
  return null;
}

function resolveTarget(input) {
  const abs = path.resolve(input || '.');
  if (!fs.existsSync(abs)) throw new Error('path not found: ' + abs);
  if (fs.statSync(abs).isFile()) return { root: path.dirname(abs), file: abs };
  return { root: abs, file: findReadme(abs) };
}

function hasHeading(lines, patterns) {
  return lines.some(l => /^#{1,6}\s+/.test(l) && patterns.some(p => p.test(l)));
}

function check(input) {
  const { root, file } = resolveTarget(input);
  const findings = [];
  const add = (rule, detail, line) => findings.push({ rule, severity: RULES[rule].severity, detail, line: line || null, message: RULES[rule].en, messageZh: RULES[rule].zh });

  if (!file) {
    add('RM-01', root);
    return finish(root, null, findings);
  }
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);

  // RM-02 H1
  const h1Idx = lines.findIndex(l => /^#\s+\S/.test(l));
  if (h1Idx === -1) add('RM-02', path.basename(file));

  // RM-03 description: prose between H1 and next heading
  if (h1Idx !== -1) {
    let prose = '';
    for (let i = h1Idx + 1; i < lines.length; i++) {
      if (/^#{1,6}\s+/.test(lines[i])) break;
      const t = lines[i].trim();
      if (!t || t.startsWith('![') || t.startsWith('[!') || t.startsWith('<') || t.startsWith('---')) continue;
      prose += t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') + ' ';
    }
    if (prose.trim().length < 40) add('RM-03', 'description length ' + prose.trim().length, h1Idx + 1);
  }

  // RM-04 / RM-05 sections
  if (!hasHeading(lines, [/install/i, /setup/i, /getting started/i, /安装/, /快速开始/])) add('RM-04', 'installation');
  if (!hasHeading(lines, [/usage/i, /example/i, /quick ?start/i, /使用/, /用法/, /示例/])) add('RM-05', 'usage');

  // RM-06 code block
  if (!text.includes('```')) add('RM-06', 'no fenced code block');

  // RM-07 / RM-11 links & images
  const linkRe = /(!?)\[([^\]]*)\]\(([^)\s]*)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = linkRe.exec(text)) !== null) {
    const isImg = m[1] === '!';
    const alt = m[2];
    const target = (m[3] || '').trim();
    const lineNo = text.slice(0, m.index).split(/\r?\n/).length;
    if (!target) { add('RM-07', 'empty link', lineNo); continue; }
    if (/^(https?:|mailto:|#|data:)/i.test(target)) continue;
    const clean = decodeURIComponent(target.split('#')[0]);
    if (!clean) continue;
    if (!fs.existsSync(path.resolve(path.dirname(file), clean))) add('RM-07', target, lineNo);
    if (isImg && !alt.trim()) add('RM-11', target, lineNo);
  }

  // RM-08 placeholders (outside code blocks)
  let inCode = false;
  lines.forEach((l, i) => {
    if (l.trim().startsWith('```')) { inCode = !inCode; return; }
    if (inCode) return;
    if (/\b(TODO|TBD|FIXME)\b|lorem ipsum|coming soon|under construction|待补充|待完善|这里填写|项目描述/i.test(l)) add('RM-08', l.trim().slice(0, 60), i + 1);
  });

  // RM-09 license
  const hasLicenseFile = fs.readdirSync(root).some(n => /^LICEN[CS]E/i.test(n));
  if (!hasLicenseFile && !hasHeading(lines, [/licen[cs]e/i, /许可证/, /授权/])) add('RM-09', 'license');

  // RM-10 length
  if (lines.length < 30) add('RM-10', lines.length + ' lines');

  // RM-12 TOC for long READMEs
  const h2Count = lines.filter(l => /^##\s+/.test(l)).length;
  if (lines.length >= 120 && h2Count >= 5 && !hasHeading(lines, [/table of contents/i, /contents/i, /目录/])) add('RM-12', lines.length + ' lines, ' + h2Count + ' sections');

  return finish(root, file, findings);
}

function finish(root, file, findings) {
  const perRule = {};
  let deduct = 0;
  for (const f of findings) {
    const d = DEDUCT[f.severity];
    perRule[f.rule] = (perRule[f.rule] || 0) + d;
    const cap = CAPS[f.rule];
    if (cap && perRule[f.rule] > cap) continue;
    deduct += d;
  }
  // Recompute with caps applied cleanly
  deduct = Object.entries(perRule).reduce((s, [r, v]) => s + Math.min(v, CAPS[r] || v), 0);
  const score = Math.max(0, 100 - deduct);
  const verdict = score >= 90 ? 'READY TO SHIP' : score >= 75 ? 'SOLID' : score >= 50 ? 'NEEDS WORK' : 'INVISIBLE';
  const verdictZh = { 'READY TO SHIP': '可以发布', 'SOLID': '基本扎实', 'NEEDS WORK': '需要补课', 'INVISIBLE': '等于没写' }[verdict];
  return { root, file, score, verdict, verdictZh, findings };
}

function formatReport(r) {
  const out = [];
  out.push('readme-check — ' + (r.file || r.root));
  out.push('Score: ' + r.score + '/100  Verdict: ' + r.verdict + '（' + r.verdictZh + '）');
  if (!r.findings.length) out.push('No findings. This README answers what / why / install / use, and every local link resolves.');
  for (const f of r.findings) {
    out.push('[' + f.rule + '][' + f.severity + ']' + (f.line ? ' line ' + f.line : '') + ' ' + f.detail + ' — ' + f.message);
  }
  return out.join('\n');
}

module.exports = { check, formatReport, RULES };
