import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import commonjs from '@rollup/plugin-commonjs'
import resolve from '@rollup/plugin-node-resolve'
import replace from '@rollup/plugin-replace'
import terser from '@rollup/plugin-terser'
import serve from 'rollup-plugin-serve'

// CSS 不打进 JS 产物，把 src/code.css 轻量压缩后拷贝到 dist/code.css
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .trim()
}

function copyCss() {
  return {
    name: 'copy-css',
    generateBundle() {
      const src = join('src', 'code.css')
      const out = join('dist', 'code.css')
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, minifyCss(readFileSync(src, 'utf8')))
    }
  }
}

const plugins = [
  commonjs(),
  resolve({ extensions: ['.js'] }),
  replace({
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    preventAssignment: true
  }),
  copyCss()
]

if (process.env.NODE_ENV === 'development') {
  plugins.push(
    serve({
      port: process.env.PORT || 9002,
      contentBase: '.'
    })
  )
}

plugins.push(terser())

export default {
  input: 'src/index.js',
  output: [
    // 浏览器全局 UMD（示例页与 <script> 直接引用）
    {
      name: 'code',
      file: 'dist/code.min.js',
      format: 'umd',
      intro: '// const DEVELOPMENT = '
    },
    // Node / CommonJS 产物
    {
      file: 'dist/code.cjs.js',
      format: 'cjs',
      exports: 'default'
    },
    // ES Module 产物（.mjs 避免包类型推断告警）
    {
      file: 'dist/code.esm.mjs',
      format: 'esm'
    }
  ],
  plugins
}
