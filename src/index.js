import { analysisForString, analysisForElement, analysisForTagName } from './analysis.js'

const TAGS = ['CODE', 'PRE', 'SCRIPT', 'XMP']

// code() 支持三种入参：
// 1. 无参：自动扫描页面上的 code / script / xmp 标签并高亮
// 2. HTMLElement：直接在该元素上重建高亮 DOM
// 3. 字符串：返回 { ast, lan } 词法分析结果
function code (element, indent) {
  if (!element) {
    return [
      ...analysisForTagName('code'),
      ...analysisForTagName('script'),
      ...analysisForTagName('xmp'),
    ]
  }

  if (typeof HTMLElement !== 'undefined' && element instanceof HTMLElement) {
    if (TAGS.includes(element.tagName)) {
      return analysisForElement(element)
    }
  }

  return analysisForString(element + '', indent)
}

// 仅在浏览器环境且脚本带 auto 属性时自动执行
if (typeof document !== 'undefined' &&
  document.currentScript &&
  document.currentScript.hasAttribute('auto')) {
  setTimeout(code)
}

export default code
