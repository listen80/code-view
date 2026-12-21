import test from 'node:test'
import assert from 'node:assert/strict'

import { analysisForString } from '../src/parse/analysisForString.js'

const JS_SAMPLE = [
  'const a = 10',
  'const b = new Date()',
  'console.log(typeof window)',
  'class A { constructor() { // something',
  '  }',
  '}',
  'let a = typeof window',
].join('\n')

const HTML_SAMPLE = [
  '<div class="container">',
  '  <div class="header">',
  '    <h1>codejs</h1>',
  '  </div>',
  '</div>',
].join('\n')

const CSS_SAMPLE = [
  '.header {',
  '  background-color: #333;',
  '  color: #fff;',
  '  padding: 10px;',
  '}',
].join('\n')

function classesOf (ast) {
  return [...new Set(ast.map(([, cls]) => cls))].sort()
}

function textOf (ast) {
  return ast.map(([text]) => text).join('')
}

test('JS 样例：语言判定为 js，文本无损还原', () => {
  const { ast, lan } = analysisForString(JS_SAMPLE)
  assert.equal(lan, 'js')
  assert.equal(textOf(ast), JS_SAMPLE)
  assert.equal(ast.length, 57)
  assert.deepEqual(classesOf(ast), [
    'dark', 'line', 'purple', 'red', 'ryan', 'ryan i', 'space', 'white',
  ])
})

test('HTML 样例：语言判定为 html，标签与属性着色', () => {
  const { ast, lan } = analysisForString(HTML_SAMPLE)
  assert.equal(lan, 'html')
  assert.equal(textOf(ast), HTML_SAMPLE)
  assert.equal(ast.length, 37)
  assert.deepEqual(classesOf(ast), ['green', 'line', 'red', 'space', 'white', 'yellow'])
})

test('CSS 样例：判定为 css，属性/颜色/单位着色，文本无损还原', () => {
  const { ast, lan } = analysisForString(CSS_SAMPLE)
  assert.equal(lan, 'css')
  assert.equal(textOf(ast), CSS_SAMPLE)
  assert.equal(ast.length, 27)
  assert.deepEqual(classesOf(ast), ['green', 'line', 'purple', 'red', 'ryan i', 'space', 'white'])
})

test('关键字 / 内置对象 / 常量 样式归类正确', () => {
  const { ast } = analysisForString('const a = null\nlet b = true')
  const byText = new Map(ast.map(([text, cls]) => [text, cls]))
  assert.equal(byText.get('const'), 'ryan i')
  assert.equal(byText.get('let'), 'ryan i')
  assert.equal(byText.get('null'), 'purple')
  assert.equal(byText.get('true'), 'purple')
})

test('连续多次调用互不串状态', () => {
  const first = analysisForString(JS_SAMPLE)
  analysisForString(HTML_SAMPLE)
  analysisForString(CSS_SAMPLE)
  const again = analysisForString(JS_SAMPLE)
  assert.deepEqual(again.ast, first.ast)
})

test('indent 参数按行剥离指定数量的前导空白', () => {
  const indented = ['  const a = 1', '  let b = 2'].join('\n')
  const { ast } = analysisForString(indented, 2)
  assert.equal(textOf(ast), ['const a = 1', 'let b = 2'].join('\n'))
})

test('空串与空白输入不抛错', () => {
  assert.doesNotThrow(() => analysisForString(''))
  assert.doesNotThrow(() => analysisForString('   \n\t '))
})
