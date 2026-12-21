import { analysisForString } from './parse/analysisForString.js'
import { createList } from './utils/domUtils.js'

export { analysisForString }

export function analysisForElement (element) {
  if (!element.codes) {
    const firstChild = element.firstChild
    const raw = firstChild ? firstChild.nodeValue : element.innerText
    const { ast, lan } = analysisForString((raw || '').replace(/^\s+|\s+$/g, ''), element.getAttribute('code'))
    element.codes = ast
    element.setAttribute('code', lan)

    const ol = createList(ast)
    if (firstChild) {
      element.replaceChild(ol, firstChild)
    } else {
      element.innerHTML = ''
      element.appendChild(ol)
    }

    if (typeof getComputedStyle !== 'undefined' &&
      getComputedStyle(element).getPropertyValue('display') === 'none') {
      element.style.display = 'block'
    }
  }
  return element
}

export function analysisForTagName (tagname) {
  const elements = document.getElementsByTagName(tagname)
  for (let k = 0, len = elements.length; k < len; k++) {
    const script = elements[k]
    if (script.src) {
      continue
    }
    analysisForElement(script)
  }
  return elements
}
