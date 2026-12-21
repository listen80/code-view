import {
  isSpace,
  isNewLine,
  isNumber,
  isHtmlLetter,
  isPunctuation,
} from '../chars.js'
import { analyzeSourceCode as analyzeSource } from './source.js'
import { analyzeCss } from './css.js'

const space = 'space'
const line = 'line'
const dark = 'dark'
const white = 'white'
const green = 'green'
const yellow = 'yellow'
const red = 'red'

export function analyzeMarkup (sc) {
  const { source } = sc

  function handleWord () {
    // tag attribute (name) = value
    sc.style = green
    sc.cache = sc.token
    while ((sc.token = source[++sc.i])) {
      if (isHtmlLetter(sc.token) || isNumber(sc.token)) {
        sc.cache += sc.token
      } else {
        sc.push(sc.cache, sc.style)
        break
      }
    }

    while (true) {
      sc.token = source[sc.i]
      if (isNewLine(sc.token)) {
        sc.handle(line)
      } else if (isSpace(sc.token)) {
        handleSpace()
      } else {
        break
      }
    }

    if (sc.token === '=') {
      sc.cache = sc.token
      // tag attribute name (=) value
      sc.style = white
      sc.i++
      sc.push(sc.cache, sc.style)

      if (isSpace(sc.token)) {
        handleSpace()
      }
      sc.token = source[sc.i]
      if (sc.token === '"' || sc.token === "'") {
        // attribute value
        sc.style = yellow
        sc.match = sc.cache = sc.token
        while ((sc.token = source[++sc.i])) {
          if (sc.token === sc.match) {
            sc.cache += sc.token
            sc.push(sc.cache, sc.style)
            sc.i++
            break
          } else if (isNewLine(sc.token)) {
            sc.push(sc.cache, sc.style)
            sc.style = line
            sc.cache = sc.token
            sc.i++
            sc.push(sc.cache, sc.style)
          } else {
            sc.cache += sc.token
          }
        }
      } else {
        if (!(!sc.token || isNewLine(sc.token) || sc.token === '>')) {
          sc.style = yellow
          sc.cache = sc.token
          while (true) {
            sc.token = source[++sc.i]
            if (!sc.token || isNewLine(sc.token) || sc.token === '>' || sc.token === ' ') {
              sc.push(sc.cache, sc.style)
              break
            } else {
              sc.cache += sc.token
            }
          }
        }
      }
    }
  }

  function handleInnerTag () {
    const endIndex = source.indexOf('</' + matchTag + '>', sc.i)
    if (endIndex !== -1 && endIndex > sc.i) {
      const preSource = sc.source
      sc.source = source.substring(sc.i, endIndex)
      sc.i = 0
      if (matchTag === 'style') {
        analyzeCss(sc)
      } else {
        analyzeSource(sc)
      }
      sc.source = preSource
      sc.i = endIndex
    }
  }

  let matchTag = ''
  let isEndTag = 0
  while (true) {
    sc.token = source[sc.i]
    if (!sc.token) {
      break
    } else if (sc.token === '<') {
      if (source[sc.i + 1] === '!') {
        if (source[sc.i + 2] === '-' && source[sc.i + 3] === '-') {
          sc.cache = '<!--'
          sc.style = dark
          sc.i += 4
          while (true) {
            sc.token = source[sc.i]
            if (!sc.token) {
              sc.cache && sc.push(sc.cache, sc.style)
            } else if (
              sc.token === '-' &&
              source[sc.i + 1] === '-' &&
              source[sc.i + 2] === '>'
            ) {
              sc.cache += '-->'
              sc.push(sc.cache, sc.style)
              sc.i += 3
              break
            } else if (isNewLine(sc.token)) {
              sc.cache && sc.push(sc.cache, sc.style)
              sc.handle(line)
              sc.cache = ''
            } else {
              sc.cache += sc.token
              sc.i++
            }
          }
          continue
        }
      }

      sc.handle(white)
      sc.token = source[sc.i]

      if (sc.token === '!' || sc.token === '?') {
        sc.handle(white)
      } else if (sc.token === '/') {
        sc.handle(white)
        isEndTag = 1
      } else {
        isEndTag = 0
      }

      sc.token = source[sc.i]
      if (isHtmlLetter(sc.token)) {
        // tag name
        getHtmlWord()
        if (isEndTag) {
          matchTag = ''
        } else {
          matchTag = sc.cache
        }
        sc.style = red
        sc.push(sc.cache, sc.style)
        while ((sc.token = source[sc.i])) {
          if (sc.token === '>') {
            // tag end
            sc.handle(white)
            if (matchTag === 'script' || matchTag === 'style') {
              handleInnerTag()
            }
            break
          } else if (isSpace(sc.token)) {
            handleSpace()
          } else if (sc.token === '"' || sc.token === "'") {
            // attribute value
            sc.style = yellow
            sc.cache = sc.match = sc.token
            while ((sc.token = source[++sc.i])) {
              if (sc.token === sc.match) {
                sc.cache += sc.token
                sc.i++
                sc.push(sc.cache, sc.style)
                break
              } else {
                sc.cache += sc.token
              }
            }
          } else if (isHtmlLetter(sc.token) || isNumber(sc.token)) {
            // tag inner word
            handleWord()
          } else if (isPunctuation(sc.token)) {
            sc.handle(white)
          } else if (isNewLine(sc.token)) {
            sc.handle(line)
          } else {
            sc.handle(white)
          }
        }
      }
    } else if (isNewLine(sc.token)) {
      sc.handle(line)
    } else if (isSpace(sc.token)) {
      handleSpace()
    } else {
      // inner html
      sc.style = white
      sc.cache = sc.token
      while (true) {
        sc.token = source[++sc.i]
        if (!sc.token || isNewLine(sc.token) || sc.token === '<') {
          sc.push(sc.cache, sc.style)
          break
        } else {
          sc.cache += sc.token
        }
      }
    }
  }
  return sc.ast

  function getHtmlWord () {
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isHtmlLetter(sc.token) || isNumber(sc.token)) {
        sc.cache += sc.token
      } else {
        break
      }
    }
  }

  function handleSpace () {
    sc.style = space
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isSpace(sc.token)) {
        sc.cache += sc.token
      } else {
        sc.push(sc.cache, sc.style)
        break
      }
    }
  }
}
