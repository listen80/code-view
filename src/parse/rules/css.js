import { CSS_PROPERTIES, CSS_VALUES, HTML_TAGS } from '../../data/lexicons.js'
import {
  isSpace,
  isNewLine,
  isHex,
  isNumber,
  isHtmlLetter,
  stripVendorPrefix,
} from '../chars.js'

const space = 'space'
const line = 'line'
const purple = 'purple'
const white = 'white'
const red = 'red'
const green = 'green'
const ryan = 'ryan'
const italic = ' i'

export function analyzeCss (sc) {
  const { source } = sc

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

  function getHex () {
    sc.style = purple
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isHex(sc.token)) {
        sc.cache += sc.token
      } else {
        break
      }
    }
  }

  function getNumber () {
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isNumber(sc.token)) {
        sc.cache += sc.token
      } else if (sc.token === '.') {
        sc.cache += sc.token
        while (true) {
          sc.token = source[++sc.i]
          if (isNumber(sc.token)) {
            sc.cache += sc.token
          } else {
            break
          }
        }
        break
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

  while (true) {
    sc.token = source[sc.i]
    if (!sc.token) {
      break
    } else if (sc.token === '/' && source[sc.i + 1] === '*') {
      sc.cache = '/*'
      sc.style = 'dark'
      sc.i += 2

      while (true) {
        sc.token = source[sc.i]
        if (!sc.token) {
          sc.cache && sc.push(sc.cache, sc.style)
          break
        } else if (sc.token === '*' && source[sc.i + 1] === '/') {
          sc.cache += '*/'
          sc.push(sc.cache, sc.style)
          sc.i += 2
          break
        } else if (isNewLine(sc.token)) {
          sc.style = 'dark'
          sc.cache && sc.push(sc.cache, sc.style)
          sc.handle(line)
          sc.cache = ''
        } else {
          sc.cache += sc.token
          sc.i++
        }
      }
    } else if (sc.token === '.' || sc.token === '#') {
      sc.match = sc.token
      sc.i++
      sc.token = source[sc.i]
      if (isHtmlLetter(sc.token)) {
        getHtmlWord()
        sc.style = green
        sc.cache = sc.match + sc.cache
        sc.push(sc.cache, sc.style)
      } else {
        sc.style = white
        sc.cache = sc.match
        sc.push(sc.cache, sc.style)
      }
    } else if (sc.token === '[') {
      sc.handle(white)
      while (true) {
        sc.token = source[sc.i]
        if (!sc.token || isNewLine(sc.token)) {
          break
        } else if (sc.token === ']') {
          sc.handle(white)
          break
        } else if (isHtmlLetter(sc.token)) {
          getHtmlWord()
          sc.style = green
          sc.push(sc.cache, sc.style)
        } else if (isSpace(sc.token)) {
          handleSpace()
        } else if (sc.token === '=') {
          sc.handle(red)
          while (true) {
            sc.token = source[sc.i]
            if (!sc.token || isNewLine(sc.token) || sc.token === ']') {
              break
            } else if (isSpace(sc.token)) {
              handleSpace()
            } else if (sc.token === '"' || sc.token === "'") {
              sc.match = sc.cache = sc.token
              sc.style = 'yellow'
              sc.i++
              while (true) {
                sc.token = source[sc.i]
                if (!sc.token || isNewLine(sc.token)) {
                  sc.cache && sc.push(sc.cache, sc.style)
                  break
                } else if (sc.token === sc.match) {
                  sc.cache += sc.token
                  sc.push(sc.cache, sc.style)
                  sc.i++
                  break
                } else {
                  sc.cache += sc.token
                  sc.i++
                }
              }
            } else if (isHtmlLetter(sc.token)) {
              getHtmlWord()
              sc.style = 'yellow'
              sc.push(sc.cache, sc.style)
            } else {
              sc.handle(white)
            }
          }
        } else {
          sc.cache = sc.token
          sc.style = white
          sc.push(sc.cache, sc.style)
          sc.i++
        }
      }
    } else if (isNewLine(sc.token)) {
      sc.handle(line)
    } else if (sc.token === ':') {
      sc.handle(white)
      while (true) {
        sc.token = source[sc.i]
        if (!sc.token) {
          break
        } else if (isSpace(sc.token)) {
          handleSpace()
        } else if (isNewLine(sc.token)) {
          sc.handle(line)
          break
        } else if (isNumber(sc.token) || sc.token === '.') {
          getNumber()
          sc.style = purple
          sc.push(sc.cache, sc.style)
          // 单位 px / em / cm / % / s
          if (sc.token === '%') {
            sc.handle(red)
          } else if (sc.token === 's') {
            sc.handle(red)
          } else if (sc.token === 'p' && source[sc.i + 1] === 'x') {
            sc.cache = 'px'
            sc.style = red
            sc.push(sc.cache, sc.style)
            sc.i += 2
          } else if (sc.token === 'e' && source[sc.i + 1] === 'm') {
            sc.cache = 'em'
            sc.style = red
            sc.push(sc.cache, sc.style)
            sc.i += 2
          } else if (sc.token === 'c' && source[sc.i + 1] === 'm') {
            sc.cache = 'cm'
            sc.style = red
            sc.push(sc.cache, sc.style)
            sc.i += 2
          }
        } else if (isHtmlLetter(sc.token)) {
          if (sc.token === '-') {
            sc.token = source[sc.i + 1]
            if (isNumber(sc.token) || sc.token === '.') {
              sc.token = '-'
              sc.handle(purple)
              continue
            } else {
              sc.token = '-'
            }
          }
          getHtmlWord()
          if (CSS_VALUES.has(stripVendorPrefix(sc.cache))) {
            sc.style = ryan
            sc.push(sc.cache, sc.style)
          } else if (sc.cache === 'important') {
            sc.style = red
            sc.push(sc.cache, sc.style)
          } else {
            sc.style = white
            sc.push(sc.cache, sc.style)
          }
        } else if (sc.token === ';') {
          sc.handle(white)
          break
        } else if (sc.token === '#') {
          sc.cache = sc.match = sc.token
          sc.i++
          sc.token = source[sc.i]
          if (isHex(sc.token)) {
            getHex()
            sc.cache = sc.match + sc.cache
            sc.style = purple
            sc.push(sc.cache, sc.style)
          } else {
            sc.style = white
            sc.push(sc.cache, sc.style)
            sc.i++
          }
        } else if (sc.token === '!') {
          sc.handle(red)
        } else {
          sc.handle(white)
        }
      }
    } else if (isSpace(sc.token)) {
      handleSpace()
    } else if (isHtmlLetter(sc.token)) {
      getHtmlWord()
      if (HTML_TAGS.has(sc.cache)) {
        sc.style = red
        sc.push(sc.cache, sc.style)
      } else if (CSS_PROPERTIES.has(stripVendorPrefix(sc.cache))) {
        sc.style = ryan + italic
        sc.push(sc.cache, sc.style)
      } else {
        sc.style = white
        sc.push(sc.cache, sc.style)
      }
    } else if (sc.token === '*') {
      sc.handle(red)
    } else if (sc.token === '-') {
      sc.handle(purple)
    } else if (sc.token === '@') {
      sc.cache = sc.token
      sc.style = red
      sc.i++
      while (true) {
        sc.token = source[sc.i]
        if (!sc.token || isNewLine(sc.token)) {
          sc.cache && sc.push(sc.cache, sc.style)
          break
        } else if (sc.token === '{') {
          sc.push(sc.cache, sc.style)
          break
        } else {
          sc.cache += sc.token
          sc.i++
        }
      }
    } else {
      sc.handle(white)
    }
  }

  return sc.ast
}
