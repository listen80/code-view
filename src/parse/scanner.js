// Scanner：词法扫描上下文，替代原解析器的模块级全局变量。
// 每次 analysisForString 调用新建一个实例，状态互不共享，杜绝串状态。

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
}
