# code-view

一个轻量、快速的代码语法高亮库，还原 Sublime Monakai 主题配色。

## 特性

- 专精：高还原 Sublime Monakai 主题配色
- 极速：手写字符扫描器，无第三方解析引擎
- 小巧：压缩后 JS 约 16KB，CSS 约 1KB

## 在线示例

- [auto](https://listen80.github.io/code-view/examples/auto.html)：页面加载后自动高亮 `code` / `script` / `xmp` 标签
- [element](https://listen80.github.io/code-view/examples/element.html)：传入 DOM 元素直接高亮
- [string](https://listen80.github.io/code-view/examples/string.html)：传入代码字符串，拿到词法分析结果
- [lang](https://listen80.github.io/code-view/examples/lang.html)：多语言样例

## 安装

### 浏览器

直接引用构建产物（CSS 需单独引入）：

```html
<link rel="stylesheet" href="https://listen80.github.io/code-view/dist/code.css" />
<script src="https://listen80.github.io/code-view/dist/code.min.js"></script>
```

### Node / 构建工具

```bash
npm install code-view
```

```js
// ESM
import code from 'code-view'
// CommonJS
const code = require('code-view')
// 样式单独引入
import 'code-view/dist/code.css'
```

## 用法

### 1. 自动扫描（无参调用）

脚本带 `auto` 属性时，页面加载后自动扫描 `code` / `script` / `xmp` 标签并高亮：

```html
<code>
const a = 10
const b = new Date()
</code>
<script src="dist/code.min.js" auto></script>
```

### 2. 传入 DOM 元素

```js
const el = document.querySelector('code')
code(el)
```

### 3. 传入代码字符串

返回词法分析结果 `{ ast, lan }`：

- `ast`：`[[文本片段, 样式类], ...]` 序列
- `lan`：判定出的语言，`js` / `html` / `css`

```js
const source = 'const a = 100'
const { ast, lan } = code(source)
console.log(lan) // js
```

可选第二个参数 `indent`，按行剥离指定数量的前导空白：

```js
const { ast } = code('  const a = 1', 2)
```

## 产物

| 产物 | 格式 | 用途 |
| --- | --- | --- |
| `dist/code.min.js` | UMD | 浏览器全局 `<script>` 直接引用 |
| `dist/code.cjs.js` | CommonJS | Node / 旧版打包工具 `require` |
| `dist/code.esm.mjs` | ES Module | 现代打包工具 `import` |
| `dist/code.css` | CSS | 主题样式，需单独引入 |

## 样式类

| 类名 | 含义 |
| --- | --- |
| `red` | 关键字 |
| `purple` | 数字 / 常量 |
| `ryan` | 内置对象 / 函数名 |
| `ryan i` | 声明关键字（`var` / `let` / `const`） |
| `gold` | 参数 / 特殊标识符 |
| `green` | HTML 标签 / CSS 类名、ID |
| `yellow` | 字符串 |
| `white` | 普通标识符 |
| `dark` | 注释 |
| `line` | 换行（行边界） |

## 开发

```bash
yarn install    # 安装依赖
yarn build      # 构建三产物 + 压缩 CSS 到 dist/
yarn start      # 开发模式，监听并启动本地服务（端口 9002）
yarn lint       # ESLint 检查
yarn test       # node:test 回归测试
```

## 许可

MIT
