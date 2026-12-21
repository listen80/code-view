import { Scanner } from './scanner.js'
import { analyzeSourceCode } from './rules/source.js'
import { analyzeMarkup } from './rules/markup.js'
import { analyzeCss } from './rules/css.js'

// 启发式语言判定：html 以标签起始；css 含块结构且无标签、带属性:值 声明；其余按 js
function detectLanguage (source) {
  if (/^\s*</.test(source)) return 'html'
  if (/\{/.test(source) && !/<[a-zA-Z/]/.test(source) && /[a-zA-Z-]+\s*:/.test(source)) {
    return 'css'
  }
  return 'js'
}

export function analysisForString (s, indent) {
  let source = s
  if (indent) {
    const reg = new RegExp('^\\s{' + indent + '}')
    source = source
      .split(/\n|\r|(?:\r\n)/)
      .map(function (v) {
        return v.replace(reg, '')
      })
      .join('\n')
  }

  const sc = new Scanner(source)
  const lan = detectLanguage(source)
  const ast = lan === 'html'
    ? analyzeMarkup(sc)
    : lan === 'css'
      ? analyzeCss(sc)
      : analyzeSourceCode(sc)
  return {
    ast,
    lan,
  }
}
