import {
  KEYWORDS,
  DECLARATION_KEYWORDS,
  CONSTANTS,
  PARAMETERS,
  BUILTINS,
} from '../../data/lexicons.js'
import {
  isSpace,
  isNewLine,
  isHex,
  isNumber,
  isPunctuation,
  isLetter,
  isLogistic,
} from '../chars.js'

const space = 'space'
const line = 'line'
const dark = 'dark'
const italic = ' i'
const white = 'white'
const purple = 'purple'
const gold = 'gold'
const red = 'red'
const yellow = 'yellow'
const green = 'green'
const ryan = 'ryan'

// 规则函数接收 Scanner 实例，所有状态读写走 scanner，不再使用模块级变量。
export function analyzeSourceCode (sc) {
  const { source } = sc

  function isRegExp () {
    let _i
    if (sc.token === '/') {
      _i = sc.i
      while (true) {
        sc.token = source[--_i]
        if (isSpace(sc.token)) {
          continue
        } else if (
          sc.token === '=' ||
          sc.token === ':' ||
          sc.token === '(' ||
          sc.token === '|' ||
          sc.token === '?' ||
          isNewLine(sc.token) ||
          !sc.token
        ) {
          _i = sc.i
          while ((sc.token = source[++_i])) {
            if (isNewLine(sc.token) || !sc.token) {
              break
            } else if (sc.token === '\\') {
              _i++
              continue
            } else if (sc.token === '/') {
              return 1
            } else {
              continue
            }
          }
          break
        } else {
          break
        }
      }
    }
  }

  function handlePunctuation () {
    if (sc.token === '/' && source[sc.i + 1] === '*') {
      sc.cache = '/*'
      sc.style = dark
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
          sc.style = dark
          sc.cache && sc.push(sc.cache, sc.style)
          sc.handle(line)
          sc.cache = ''
        } else {
          sc.cache += sc.token
          sc.i++
        }
      }
    } else if (sc.token === '/' && source[sc.i + 1] === '/') {
      sc.cache = '//'
      sc.i++
      sc.style = dark
      while (true) {
        sc.token = source[++sc.i]
        if (!sc.token) {
          sc.push(sc.cache, sc.style)
          break
        } else if (isNewLine(sc.token)) {
          sc.push(sc.cache, sc.style)
          sc.cache = sc.token
          sc.style = line
          sc.push(sc.cache, sc.style)
          break
        } else {
          sc.cache += sc.token
        }
      }
      sc.i++
    } else if (sc.token === "'" || sc.token === '"') {
      sc.match = sc.cache = sc.token
      sc.style = yellow
      while (true) {
        sc.token = source[++sc.i]
        if (!sc.token || isNewLine(sc.token)) {
          sc.cache && sc.push(sc.cache, sc.style)
          break
        } else if (sc.token === '\\') {
          sc.style = yellow
          sc.push(sc.cache, sc.style)
          sc.cache = sc.token + source[++sc.i]
          sc.style = purple
          sc.push(sc.cache, sc.style)
          sc.cache = ''
        } else if (sc.token === sc.match) {
          sc.cache += sc.token
          sc.style = yellow
          sc.push(sc.cache, sc.style)
          break
        } else {
          sc.cache += sc.token
        }
      }
      sc.i++
    } else if (sc.token === '/' || isLogistic(sc.token)) {
      sc.match = isRegExp()
      if (sc.match === 1) {
        sc.cache = '/'
        sc.style = yellow
        sc.push(sc.cache, sc.style)
        sc.i++
        while (true) {
          sc.token = source[sc.i]
          if (!sc.token || isNewLine(sc.token)) {
            sc.cache && sc.push(sc.cache, sc.style)
          } else if (sc.token === '\\') {
            sc.style = purple
            sc.cache = sc.token + source[++sc.i]
            sc.push(sc.cache, sc.style)
            sc.i++
          } else if (sc.token === '/') {
            sc.style = yellow
            sc.cache = sc.token
            sc.push(sc.cache, sc.style)
            sc.i++
            sc.cache = ''
            while ((sc.token = source[sc.i])) {
              if (~'gi'.indexOf(sc.token)) {
                sc.style = red
                sc.cache += sc.token
                sc.i++
              } else {
                break
              }
            }
            sc.cache && sc.push(sc.cache, sc.style)
            break
          } else if (isLogistic(sc.token)) {
            sc.handle(red)
          } else if (isLetter(sc.token)) {
            sc.style = yellow
            getWord()
            sc.push(sc.cache, sc.style)
            sc.cache = ''
          } else {
            sc.handle(yellow)
          }
        }
      } else {
        // logic
        sc.style = red
        sc.cache = source[sc.i]
        while ((sc.token = source[++sc.i])) {
          if (isLogistic(sc.token)) {
            sc.cache += sc.token
          } else {
            sc.push(sc.cache, sc.style)
            break
          }
        }
      }
    } else {
      sc.handle(white)
    }
  }

  function handleNumberAndHex () {
    sc.style = purple
    sc.cache = sc.token
    if (sc.token === '0' && (source[sc.i + 1] === 'x' || source[sc.i + 1] === 'X')) {
      // 0x 十六进制
      sc.cache += source[++sc.i]
      while (true) {
        sc.token = source[++sc.i]
        if (isHex(sc.token)) {
          sc.cache += sc.token
        } else {
          sc.push(sc.cache, sc.style)
          break
        }
      }
    } else {
      handleNumber()
    }
  }

  function handleNumber () {
    sc.style = purple
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isNumber(sc.token)) {
        sc.cache += sc.token
      } else {
        sc.push(sc.cache, sc.style)
        break
      }
    }
  }

  function getWord () {
    sc.cache = sc.token
    while (true) {
      sc.token = source[++sc.i]
      if (isLetter(sc.token) || isNumber(sc.token)) {
        sc.cache += sc.token
      } else {
        break
      }
    }
  }

  function handleFunction () {
    let len = sc.ast.length - 1
    if (len > -1) {
      sc.token = sc.ast[len][0][0]
      if (isSpace(sc.token)) {
        len--
        sc.token = sc.ast[len][0][0]
      }
      if (sc.token === ':' || sc.token === '=') {
        len--
        sc.token = sc.ast[len][0][0]
        if (isSpace(sc.token)) {
          len--
          sc.token = sc.ast[len][0][0]
        }
        if (isLetter(sc.token)) {
          sc.ast[len][1] = 'green'
        }
      }
    }
    sc.token = source[sc.i]
    sc.cache = 'function'
    sc.style = ryan + italic
    sc.push(sc.cache, sc.style)
  }

  while (true) {
    sc.token = source[sc.i]
    if (!sc.token) {
      break
    } else if (isSpace(sc.token)) {
      handleSpace()
    } else if (isNewLine(sc.token)) {
      sc.handle(line)
    } else if (isNumber(sc.token)) {
      handleNumberAndHex()
    } else if (isLetter(sc.token)) {
      getWord()
      if (sc.cache === 'function') {
        handleFunction()
        if (isSpace(sc.token)) {
          handleSpace()
        }
        if (isLetter(sc.token)) {
          getWord()
          sc.style = green
          sc.push(sc.cache, sc.style)
          if (isSpace(sc.token)) {
            handleSpace()
          }
        }
        if (sc.token === '(') {
          sc.handle(white)
          while (true) {
            sc.token = source[sc.i]
            if (isSpace(sc.token)) {
              handleSpace()
            } else if (sc.token === ',') {
              sc.handle(white)
            } else if (isLetter(sc.token)) {
              getWord()
              sc.style = gold + italic
              sc.push(sc.cache, sc.style)
            } else {
              break
            }
          }
        }
      } else {
        if (DECLARATION_KEYWORDS.has(sc.cache)) {
          sc.style = ryan + italic
        } else if (KEYWORDS.has(sc.cache)) {
          sc.style = red
        } else if (PARAMETERS.has(sc.cache)) {
          sc.style = gold + italic
        } else if (BUILTINS.has(sc.cache)) {
          sc.style = ryan
        } else if (CONSTANTS.has(sc.cache)) {
          sc.style = purple
        } else {
          sc.style = white

          if (sc.token === '(') {
            sc.style = ryan
          } else if (isSpace(sc.token)) {
            while (true) {
              sc.token = source[sc.i + 1]
              if (isSpace(sc.token)) {
                handleSpace()
              } else if (sc.token === '(') {
                sc.style = ryan
                break
              } else {
                break
              }
            }
          }
        }
        sc.push(sc.cache, sc.style)
      }
    } else if (isPunctuation(sc.token)) {
      handlePunctuation()
    } else {
      sc.handle(white)
    }
  }

  return sc.ast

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
