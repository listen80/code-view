import { Scanner } from './scanner.js'
import { analyzeSourceCode } from './rules/source.js'
import { analyzeMarkup } from './rules/markup.js'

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
  const lan = /^\s*</.test(source) ? 'html' : 'js'
  const ast = lan === 'html' ? analyzeMarkup(sc) : analyzeSourceCode(sc)
  return {
    ast,
    lan,
  }
}
