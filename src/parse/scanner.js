// Scanner：词法扫描上下文，替代原解析器的模块级全局变量。
// 每次 analysisForString 调用新建一个实例，状态互不共享，杜绝串状态。

import { isSpace, isNumber, isHtmlLetter } from './chars.js'

export class Scanner {
  /**
   * @param {string} source 原始代码
   */
  constructor (source) {
    this.source = source
    this.i = 0
    /** @type {Array<[string, string|null]>} 词法序列 */
    this.ast = []
    // 当前扫描缓存
    this.token = undefined
    this.style = undefined
    this.cache = undefined
    this.match = undefined
  }

  /** 当前指针字符，越界返回空串 */
  peek () {
    return this.source[this.i] ?? ''
  }

  /** 向前取偏移处字符 */
  at (offset) {
    return this.source[this.i + offset] ?? ''
  }

  /** 指针后移一位并返回新字符 */
  next () {
    this.i++
    return this.peek()
  }

  get eof () {
    return this.i >= this.source.length
  }

  /** 推入一个词法片段 */
  push (text, style) {
    this.ast.push([text, style])
  }

  /** 推入当前 token 并后移指针 */
  handle (style) {
    this.ast.push([this.token, style])
    this.i++
  }

  /** 连续读取空白字符到缓存，返回缓存文本 */
  readSpace () {
    let cache = this.token
    while (true) {
      this.token = this.source[++this.i]
      if (isSpace(this.token)) {
        cache += this.token
      } else {
        break
      }
    }
    return cache
  }

  /** 连续读取字母/数字/连字符到缓存（HTML 词），返回缓存文本 */
  readWord () {
    let cache = this.token
    while (true) {
      this.token = this.source[++this.i]
      if (isHtmlLetter(this.token) || isNumber(this.token)) {
        cache += this.token
      } else {
        break
      }
    }
    return cache
  }

  /** 连续读取数字（含小数）到缓存，返回缓存文本 */
  readNumber () {
    let cache = this.token
    while (true) {
      this.token = this.source[++this.i]
      if (isNumber(this.token)) {
        cache += this.token
      } else if (this.token === '.') {
        cache += this.token
        while (true) {
          this.token = this.source[++this.i]
          if (isNumber(this.token)) {
            cache += this.token
          } else {
            break
          }
        }
        break
      } else {
        break
      }
    }
    return cache
  }
}
