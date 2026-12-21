// 字符分类判定，纯函数，不依赖扫描状态。

export function isSpace (token) {
  return token && /[\v\t ]/.test(token)
}

export function isNewLine (token) {
  return token === '\n' || token === '\r'
}

export function isHex (token) {
  return token && /[0-9A-Fa-f]/.test(token)
}

export function isNumber (token) {
  return token && /[0-9]/.test(token)
}

export function isPunctuation (token) {
  return "~`!@#$%^&*()-_+=[]{}\\;:'\"|,.<>/?".indexOf(token) !== -1
}

export function isLetter (token) {
  return token && /[a-zA-Z_]/.test(token)
}

export function isHtmlLetter (token) {
  return isLetter(token) || token === '-'
}
export function isLogistic (token) {
  return '$!+-=*%&|^<>'.indexOf(token) !== -1
}

export function stripVendorPrefix (word) {
  return word.replace(/^-(webkit|moz|ms|o)-/, '')
}
