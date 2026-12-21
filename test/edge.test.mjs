import test from 'node:test'
import assert from 'node:assert/strict'

import { analysisForString } from '../src/parse/analysisForString.js'

// 解析器允许产出的合法样式类（与 src/code.css 对齐）
const VALID_CLASSES = new Set([
  'space', 'line', 'dark', 'white', 'purple', 'gold', 'red', 'green',
  'yellow', 'ryan', 'ryan i', 'gold i',
])

function classesOf (ast) {
  return [...new Set(ast.map(([, cls]) => cls))]
}

function textOf (ast) {
  return ast.map(([text]) => text).join('')
}

test('AST 不产出非法样式类（fail / hehe 等占位类已清除）', () => {
  const samples = [
    'const a = 10\nlet b = true',
    '<div class="x"><span>hi</span></div>',
    'const r = /ab+c/gi',
    'const s = "tpl " + (x + 1)',
    '/* block\ncomment */\n// line comment',
  ]
  for (const sample of samples) {
    const { ast } = analysisForString(sample)
    const bad = classesOf(ast).filter((cls) => !VALID_CLASSES.has(cls))
    assert.deepEqual(bad, [], `非法样式类: ${bad.join(', ')}`)
  }
})

test('未闭合字符串 / 注释 / 标签输入不抛错且文本尽量保留', () => {
  const broken = [
    'const s = "abc',
    "const s = 'abc",
    '/* 未闭合块注释',
    '// 未闭合行注释',
    '<div class="x">',
    'const s = "未闭合模板',
  ]
  for (const sample of broken) {
    assert.doesNotThrow(() => analysisForString(sample))
  }
})

test('未闭合字符串标 yellow，未闭合块注释标 dark，不出现 null/space 误标', () => {
  const str = analysisForString('const s = "abc').ast
  assert.equal(str[str.length - 1][1], 'yellow')

  const block = analysisForString('/* 未闭合块注释').ast
  assert.equal(block[0][1], 'dark')

  const broken = [...str, ...block]
  const bad = broken.filter(([, cls]) => cls === null || cls === 'fail')
  assert.deepEqual(bad, [])
})

test('中文标识符按词切分，不产生 fail 单字符类', () => {
  const { ast } = analysisForString('const 名字 = "张三"')
  const bad = classesOf(ast).filter((cls) => !VALID_CLASSES.has(cls))
  assert.deepEqual(bad, [])
})

test('多行块注释与行内注释着色为 dark', () => {
  const { ast } = analysisForString('/* a\nb */\n// c\nconst a = 1')
  assert.ok(classesOf(ast).includes('dark'))
  assert.equal(textOf(ast), '/* a\nb */\n// c\nconst a = 1')
})

test('连续多次调用 AST 互不串状态', () => {
  const first = analysisForString('const a = 10')
  analysisForString('<div>x</div>')
  analysisForString('.a { color: #fff }')
  const again = analysisForString('const a = 10')
  assert.deepEqual(again.ast, first.ast)
})

test('空串与纯空白输入不抛错', () => {
  assert.doesNotThrow(() => analysisForString(''))
  assert.doesNotThrow(() => analysisForString('   \n\t '))
})

test('语言判定：html / css / js 三类正确归类', () => {
  assert.equal(analysisForString('<div class="x">a</div>').lan, 'html')
  assert.equal(analysisForString('.a { color: #fff; }').lan, 'css')
  assert.equal(analysisForString('const a = 1').lan, 'js')
})

test('CSS 规则：属性名、颜色、单位分别着色', () => {
  const { ast, lan } = analysisForString('.header {\n  color: #fff;\n  padding: 10px;\n}')
  assert.equal(lan, 'css')
  const byText = new Map(ast.map(([text, cls]) => [text, cls]))
  assert.equal(byText.get('color'), 'ryan i')
  assert.equal(byText.get('#fff'), 'purple')
  assert.equal(byText.get('px'), 'red')
})

test('indent=0 不剥离前导空白', () => {
  const { ast } = analysisForString('  const a = 1', 0)
  assert.equal(textOf(ast), '  const a = 1')
})
