# code-view 重构文档

> 目标：在不破坏现有对外行为（`code(source)` 返回 `{ ast, lan }`、DOM 挂载、三产物 + CSS）的前提下，把当前 935 行的巨型手写扫描器逐步拆成可测试、可扩展、无全局状态的结构。
>
> 仓库：https://github.com/listen80/code-view ｜ 包名：`code-view` ｜ 许可：MIT

## 1. 现状盘点

### 1.1 规模与结构

| 文件 | 行数 | 职责 |
| --- | --- | --- |
| `src/parse/analysisForString.js` | 935 | 核心词法扫描器（JS / HTML / CSS 三套规则），占全部源码约 90% |
| `src/analysis.js` | 35 | DOM 元素高亮、按标签名批量扫描 |
| `src/index.js` | 28 | 对外入口 `code()`，三种入参分发 + `auto` 自动执行 |
| `src/utils/domUtils.js` | 22 | AST 序列 → 带行号 `<ol>` DOM |
| `src/code.css` | 56 | Monakai 主题样式类 |
| `test/analysis.test.mjs` | 79 | `node:test` 7 条样例回归 |
| `rollup.config.js` | 68 | Rollup 三产物构建 + CSS 拷贝压缩 |

### 1.2 技术栈与产物

- 构建：Rollup 4 + Terser；产出 UMD（`code.min.js`）、CJS（`code.cjs.js`）、ESM（`code.esm.mjs`）、独立 `code.css`。
- 语言判定：仅二分——`/^\s*</` 命中判 `html`，否则一律 `js`；纯 CSS 也被判成 `js`。
- 测试：`node --test test/*.test.mjs`，7 条用例，断言写死 token 数量。
- 现状：`npm run lint` 零告警、`npm test` 7 条全过，但绿灯掩盖了下文列出的结构与边界问题。

### 1.3 对外接口（重构需保持兼容）

```js
// 1. 无参：自动扫描页面 code / script / xmp 标签
code()

// 2. HTMLElement：在该元素上重建高亮 DOM
code(el)

// 3. 字符串：返回词法分析结果
const { ast, lan } = code(source, indent)
// ast: [[文本片段, 样式类], ...]；lan: 'js' | 'html'
```

样式类：`red / purple / ryan / ryan i / gold / green / yellow / white / dark / line / space`。

## 2. 问题诊断

### 2.1 P0 — 架构性问题

| 编号 | 问题 | 位置 / 证据 | 影响 |
| --- | --- | --- | --- |
| A1 | **模块级可变全局状态**：`source/token/style/cache/match/i/analysis` 全为模块级 `let`，嵌套函数靠闭包读写 | `analysisForString.js:13-14` | 并发/异步两次调用互相覆盖；漏重置即脏数据；函数无法单测、无法复用 |
| A2 | **935 行巨型状态机**：三个超大 `while(true)` + 长串 `if/else if`，最深嵌套 6 层，手工挪指针 `source[++i]` | `analysisForSourceCode` / `analysisForMarkupCode` / `analysisForCSSCode` | 改一处着色需在大文件里找指针；串/注释/正则/标签逻辑重复 3~4 份 |
| A3 | **词法未分层**：字符识别、单词读取、串/注释/正则/标签规则混在同一循环 | 同上 | 加语言、修 bug 成本高；边界越界全靠 `!token` 兜底 |

### 2.2 P1 — 能力缺陷（已实测复现）

| 编号 | 问题 | 实测证据 |
| --- | --- | --- |
| B1 | 中文 / 非 ASCII 标识符被切成 `fail` 单字符，`fail` 不是合法样式类，CSS 无对应规则 | `const 名字 = "张三"` → `名/字` 标 `fail` |
| B2 | 模板字符串整体不着色，`${}` 插值内容按普通 JS 裸扫 | `` `a ${x+1} b` `` 全白/红字 |
| B3 | 正则使用占位样式类 `yellow hehe`，CSS 未定义该类 | 正则 AST 中出现 `yellow hehe` |
| B4 | 未闭合字符串 / 注释不兜底，吞掉后续整段代码 | `"abc` 无结尾引号时后续内容被并入串 |
| B5 | 语言判定过粗：CSS 判 `js`；示例 20 种语言全按 js/html 染色 | `.a { color:#fff }` → `lan: js` |
| B6 | 未闭合 HTML 标签 / 属性换行靠状态机侥幸通过，无容错恢复点 | 多行属性、缺 `>` 时 token 易错位 |

### 2.3 P1 — 工程卫生

| 编号 | 问题 | 位置 / 证据 |
| --- | --- | --- |
| C1 | 死函数 / 未用常量：`getHex`、`isParameter` 等定义后无有效调用 | 解析器内 |
| C2 | 拼写与调试残留：`hanldeNumber()`、`oxabc十六进制`、`ideogwhitespace`（词条拼错）、`handle('fail')`、`yellow hehe` 占位类 | `analysisForString.js:345/640/778/840/959/187` |
| C3 | 词条内嵌超长逗号字符串，`cssValues` 内部整段重复两遍；判定用线性 `indexOf`，未用 `Set` | `analysisForString.js:177-189` |
| C4 | 样式类与 CSS 对不上：README 列了 `dark/gold/ryan i`，`code.css` 仅定义部分；`dark`（注释色）查无规则 | `src/code.css` |

### 2.4 P2 — 渲染层 / API / 工程化

| 编号 | 问题 | 位置 / 证据 |
| --- | --- | --- |
| D1 | 行号缩进公式可疑：`String(count).length / 2 + 1.3 + 'em'`，10~99 行时两位数行号贴边 | `domUtils.js:21` |
| D2 | 混合子节点（文本 + 子元素）只取第一个文本节点，内容丢失 | `analysis.js:9` |
| D3 | 缓存标志挂在 DOM 元素 `element.codes` 上，污染 DOM，未用 `WeakMap` | `analysis.js:7,11` |
| D4 | 传入非标签元素被静默当字符串处理，`element + ''` 得到 `[object HTMLElement]`，无报错 | `index.js:18-24` |
| D5 | 自研 CSS 压缩仅去注释/压空白，未接 PostCSS；UMD `intro` 残留无意义注释行 | `rollup.config.js` |
| D6 | 测试断言写死 `ast.length`，解析器正常微调会连带改测试；无 CI、无浏览器渲染测试、无 TS 类型声明 | `test/analysis.test.mjs`、`package.json` |

## 3. 优化路线（三阶段）

### 阶段 1 — 止血清理（不改对外行为）

目标：消除死代码与残留，对齐样式类，修明显渲染 bug，补边界测试，保证 `lint + test + build` 全绿。

- [x] 1.1 删除死函数、未用常量与 `fail` / `yellow hehe` 占位类；清理拼写残留注释。
- [x] 1.2 词条表（关键字 / 标签 / CSS 属性 / CSS 值 / 内置对象 / 常量）抽到 `src/data/lexicons.js`，去重并改用 `Set` 做 O(1) 判定。
- [x] 1.3 补齐 `code.css` 缺失样式类（注释 `dark` 等），对齐 README 类名表。
- [x] 1.4 修 `createList` 行号缩进：按行号位数给固定 padding。
- [x] 1.5 DOM 缓存标志从 `element.codes` 改为模块内 `WeakMap`。
- [x] 1.6 补边界测试：空串、纯空白、未闭合串/注释、中文标识符、连续调用隔离、`indent=0`。
- [x] 1.7 跑通 `npm run lint`、`npm test`、`npm run build`，记录产物体积。

> 阶段 1 结果：`lint` 零告警；`test` 14 条全过（原 7 + 新增 7）；`build` 三产物 + CSS 正常生成。源码解析器由 935 行降至 904 行，词条归集到 `src/data/lexicons.js`（162 行）。

### 阶段 2 — 解析器重构（核心，测试做安全网）

- [x] 2.1 去掉模块级全局状态：`source / i / ast / cache` 收进 `Scanner` 上下文对象，函数显式传参，入口 `new Scanner(s)`。
- [x] 2.2 分词法层：`chars.js`（字符分类纯函数）→ `scanner.js`（扫描上下文）→ `rules/`（source / markup / css 三套规则）；三套扫描器复用公共原语。
- [x] 2.3 词条表独立成 `data/lexicons.js`，为注册新语言留口。
- [x] 2.4 容错：未闭合串标 `yellow`、未闭合块注释兜底 `dark`，不再出现 `null` / `space` 误标。

> 阶段 2 结果：解析器由单文件 935 行拆为 `scanner.js(43) + chars.js(28) + rules/source.js(360) + rules/markup.js(241) + rules/css.js(300) + 入口(22)`；模块级 `let` 全局状态全部移除，每次调用独立 `Scanner` 实例。重构前后 9 个样例 AST 逐字对比零回退；`lint` 零告警，`test` 15 条全过，`build` 正常。
>
> 遗留（阶段 3 处理）：模板串 / 正则 / 中文标识符的精细着色；CSS 独立语言判定；规则间仍有少量重复原语可进一步下沉到 scanner。

### 阶段 3 — 能力与工程化（按需）

- [x] 3.1 语言判定从二分扩为 js / html / css 三类启发式识别；示例页只保留真正支持的样例。
- [x] 3.2 补 TS 类型声明（`types/index.d.ts` + `package.json` `types`/exports 映射）；加 CI 工作流（lint + test + build，Node 18/20/22）。
- [x] 3.3 读词 / 读空白 / 读数字公共原语下沉到 Scanner；“只出 AST 不碰 DOM”的纯函数 `analysisForString` 与挂载点已分离。
- [ ] 3.4 渲染层自定义主题 / 类名映射（留作后续）；PostCSS 接入（留作后续）；模板串 / 中文标识符精细着色（留作后续）。

> 阶段 3 结果：语言判定支持 `js / html / css`；新增类型声明与 CI；Scanner 公共原语复用。`lint` 零告警，`test` 17 条全过，`build` 正常。

## 4. 验收标准

### 4.1 行为兼容（阶段 1 必须满足）

- 现有 7 条样例测试全部通过；AST 文本与原文无损还原。
- 三产物（UMD / CJS / ESM）与 CSS 正常构建，产物体积不显著增大。
- 浏览器示例页 `auto / element / string / lang` 渲染不回退。

### 4.2 代码质量（阶段 1 收尾应达到）

- 解析器内无 `fail` / `hehe` / 拼错词条 / 调试注释残留。
- 词条判定为 `Set` 查找，无重复词条段。
- 每个样式类在 `code.css` 中有对应规则，README 表与 CSS 一致。
- 新增边界用例覆盖第 2.2 节中阶段 1 可覆盖的条目。

### 4.3 阶段 2 准入条件

- 阶段 1 全部勾选，`lint / test / build` 全绿。
- 边界测试已能在重构前后对比 AST，防止着色回退。

## 5. 风险与约束

- **不破坏包接口**：默认导出签名、`{ ast, lan }` 结构、样式类名保持不变；内部重构不对外暴露新全局。
- **词条颜色不随意改**：Monakai 配色属于对外可视行为，阶段 1 只补缺失规则，不改既有颜色值。
- **先加测试再动解析器**：阶段 2 重构前，阶段 1 的边界用例必须先落地作为安全网。
