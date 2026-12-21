// code-view 类型声明

/** 单个词法片段：[原始文本, 样式类] */
export type CodeToken = [text: string, className: string]

/** 判定出的语言 */
export type CodeLanguage = 'js' | 'html' | 'css'

/** 词法分析结果 */
export interface CodeAnalysis {
  /** 高亮词法序列 */
  ast: CodeToken[]
  /** 判定出的语言 */
  lan: CodeLanguage
}

/**
 * 语法高亮入口。
 * - 无参：自动扫描页面上的 code / script / xmp 标签并高亮
 * - 传入 HTMLElement：在该元素上重建高亮 DOM
 * - 传入字符串：返回词法分析结果
 *
 * @param element 代码字符串、DOM 元素或省略
 * @param indent  可选，按行剥离的前导空白数量
 */
declare function code (element?: string | HTMLElement, indent?: number): CodeAnalysis | HTMLElement | HTMLElement[]

export default code

/** 对字符串做词法分析，返回 AST 与语言判定 */
export function analysisForString (source: string, indent?: number): CodeAnalysis

/** 在指定元素上重建高亮 DOM */
export function analysisForElement (element: HTMLElement): HTMLElement

/** 按标签名批量扫描页面元素并高亮 */
export function analysisForTagName (tagname: string): HTMLCollection
