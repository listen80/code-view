// 将高亮词法序列 [文本, 样式类] 渲染为带行号的 <ol> 列表
export function createList (codes) {
  const ol = document.createElement('ol')
  let li = document.createElement('li')
  let count = 0

  for (let x = 0, len = codes.length; x < len; x++) {
    const code = codes[x]
    const span = document.createElement('span')
    span.appendChild(document.createTextNode(code[0]))
    span.className = code[1]
    if (span.className === 'line') {
      ol.appendChild(li)
      li = document.createElement('li')
      count++
    } else {
      li.appendChild(span)
    }
  }

  ol.appendChild(li)
  // 行号占位按位数留出固定宽度：1 位 1.8em，每多一位再加 0.6em
  const digits = String(Math.max(count, 1)).length
  ol.style.paddingLeft = (1.8 + (digits - 1) * 0.6) + 'em'
  return ol
}
