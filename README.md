# readme-check

Your README is your landing page — most visitors decide in ten seconds whether to try your project or close the tab. readme-check audits a README in seconds and tells you, in plain language, exactly what is missing or broken: no install section, no usage example, dead local links, leftover placeholders, no license. Scored 0–100 with a one-word verdict. Zero dependencies.

你的 README 就是项目的落地页——大多数访客十秒内就决定试用还是关掉。readme-check 几秒内给 README 做完体检，用白话指出缺什么、坏在哪：没有安装章节、没有用法示例、本地链接失效、占位符没删、没有许可证。0–100 分加一词结论，零依赖。

## Installation

You need Node.js 18 or newer. Clone and run — there is nothing to install:

需要 Node.js 18 以上。克隆下来直接跑，没有任何依赖要装：

```bash
git clone https://github.com/li123shengsheng-cyber/readme-check.git
cd readme-check
node bin/readme-check.js /path/to/your/project
```

## Usage

```bash
# Audit the current directory (exit code 1 when the score is below 70)
node bin/readme-check.js .

# Audit a specific project or a single README file
node bin/readme-check.js ../my-project
node bin/readme-check.js ../my-project/README.md

# Machine-readable output, and a custom CI gate
node bin/readme-check.js . --json
node bin/readme-check.js . --min-score=90
```

Example output:

```text
readme-check — /home/you/my-project/README.md
Score: 19/100  Verdict: INVISIBLE（等于没写）
[RM-04][high] installation — No installation section — people cannot try what they cannot install
[RM-07][medium] line 7 docs/missing.md — Local link or image target does not exist on disk
```

Try the bundled examples: `examples/healthy` scores 100 (READY TO SHIP), `examples/broken` scores 19 (INVISIBLE).

仓库自带示例：`examples/healthy` 得 100 分（可以发布），`examples/broken` 得 25 分（等于没写）。

## Rules 规则

| Rule | Severity | What it catches 它查什么 |
| --- | --- | --- |
| RM-01 | high | No README at the project root 根目录没有 README |
| RM-02 | high | No H1 title 没有一级标题 |
| RM-03 | high | Description under the title is under 40 characters 标题下简介不足 40 字 |
| RM-04 | high | No installation section 没有安装章节 |
| RM-05 | high | No usage section 没有用法章节 |
| RM-06 | medium | No fenced code block anywhere 全文没有代码块 |
| RM-07 | medium | Local link/image target missing, or an empty link 本地链接失效或为空 |
| RM-08 | medium | Placeholder text left behind 留着占位符没删 |
| RM-09 | medium | No License section and no LICENSE file 没有许可证 |
| RM-10 | medium | Under 30 lines long 不足 30 行 |
| RM-11 | low | Image without alt text 图片没有 alt 文本 |
| RM-12 | low | 120+ lines and 5+ sections but no table of contents 长文没有目录 |

Verdicts 结论：90+ READY TO SHIP 可以发布 · 75–89 SOLID 基本扎实 · 50–74 NEEDS WORK 需要补课 · under 50 INVISIBLE 等于没写. Section headings are recognised in English and Chinese（章节标题中英双语都认）.

## Tests

```bash
npm test
```

14 tests, all passing: the healthy example at 100, the broken example at 19, plus one focused test per rule and per edge case (external links never flagged, placeholders inside code blocks ignored, a LICENSE file alone satisfying RM-09).

## License

MIT — see [LICENSE](LICENSE).
