import {
  KEYWORDS,
  DECLARATION_KEYWORDS,
  CONSTANTS,
  PARAMETERS,
  BUILTINS,
  HTML_TAGS,
  CSS_PROPERTIES,
  CSS_VALUES,
} from '../data/lexicons.js'

const space = 'space'
const line = 'line'
const dark = 'dark'
const italic = ' i'
const white = 'white'
const purple = 'purple'
const gold = 'gold'
const red = 'red'
const green = 'green'
const yellow = 'yellow'
const ryan = 'ryan'

let source = ''
let token, style, cache, match, i, analysis

function push (cache, style) {
  analysis.push([cache, style])
}

function isSpace (token) {
  return token && /[\v\t ]/.test(token)
}

function isNewLine (token) {
  return token === '\n' || token === '\r'
}

function isHex (token) {
  return token && /[0-9A-Fa-f]/.test(token)
}

function isNumber (token) {
  return token && /[0-9]/.test(token)
}

function isPunctuation (token) {
  return "~`!@#$%^&*()-_+=[]{}\\;:'\"|,.<>/?".indexOf(token) !== -1
}

function isLetter (token) {
  return token && /[a-zA-Z_]/.test(token)
}

function isHtmlLetter () {
  return isLetter(token) || token === '-'
}

function isLogistic (token) {
  return '$!+-=*%&|^<>'.indexOf(token) !== -1
}

function isKeyword () {
  return KEYWORDS.has(cache)
}

function isConstant () {
  return CONSTANTS.has(cache)
}

function isVariable () {
  return DECLARATION_KEYWORDS.has(cache)
}

function isParameter () {
  return PARAMETERS.has(cache)
}

function isNormal () {
  return BUILTINS.has(cache)
}

function getHex () {
  style = purple
  cache = token
  while (true) {
    token = source[++i]
    if (isHex(token)) {
      cache += token
    } else {
      break
    }
  }
}

function getNumber () {
  cache = token
  while (true) {
    token = source[++i]
    if (isNumber(token)) {
      cache += token
    } else if (token === '.') {
      cache += token
      while (true) {
        token = source[++i]
        if (isNumber(token)) {
          cache += token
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

function getWord () {
  cache = token
  while (true) {
    token = source[++i]
    if (isLetter(token) || isNumber(token)) {
      cache += token
    } else {
      break
    }
  }
}

function getHtmlWord () {
  cache = token
  while (true) {
    token = source[++i]
    if (isHtmlLetter() || isNumber(token)) {
      cache += token
    } else {
      break
    }
  }
}

function isTargetName () {
  return HTML_TAGS.has(cache)
}

function stripVendorPrefix (word) {
  return word.replace(/^-(webkit|moz|ms|o)-/, '')
}

function isCssKey () {
  return CSS_PROPERTIES.has(stripVendorPrefix(cache))
}

function isCssValue () {
  return CSS_VALUES.has(stripVendorPrefix(cache))
}

function handle (style) {
  analysis.push([token, style])
  i++
}

function handleSpace () {
  style = space
  cache = token
  while (true) {
    token = source[++i]
    if (isSpace(token)) {
      cache += token
    } else {
      push(cache, style)
      break
    }
  }
}

function handleNumber () {
  style = purple
  cache = token
  while (true) {
    token = source[++i]
    if (isNumber(token)) {
      cache += token
    } else {
      push(cache, style)
      break
    }
  }
}

function analysisForCSSCode () {
  while (true) {
    token = source[i]
    if (!token) {
      break
    } else if (token === '/' && source[i + 1] === '*') {
      cache = '/*'
      i += 2

      while (true) {
        token = source[i]
        if (!token) {
          cache && push(cache, style)
          break
        } else if (token === '*' && source[i + 1] === '/') {
          cache += '*/'
          push(cache, style)
          i += 2
          break
        } else if (isNewLine(token)) {
          style = dark
          cache && push(cache, style)
          handle(line)
          cache = ''
        } else {
          cache += token
          i++
        }
      }
    } else if (token === '.' || token === '#') {
      match = token
      i++
      token = source[i]
      if (isHtmlLetter()) {
        getHtmlWord()
        style = green
        cache = match + cache
        push(cache, style)
      } else {
        style = white
        cache = match
        push(cache, style)
      }
    } else if (token === '[') {
      handle(white)
      while (true) {
        token = source[i]
        if (!token || isNewLine(token)) {
          break
        } else if (token === ']') {
          handle(white)
          break
        } else if (isHtmlLetter()) {
          getHtmlWord()
          style = green
          push(cache, style)
        } else if (isSpace(token)) {
          handleSpace()
        } else if (token === '=') {
          handle(red)
          while (true) {
            token = source[i]
            if (!token || isNewLine(token) || token === ']') {
              break
            } else if (isSpace(token)) {
              handleSpace()
            } else if (token === '"' || token === "'") {
              match = cache = token
              style = yellow
              i++
              while (true) {
                token = source[i]
                if (!token || isNewLine(token)) {
                  cache && push(cache, style)
                  break
                } else if (token === match) {
                  cache += token
                  push(cache, style)
                  i++
                  break
                } else {
                  cache += token
                  i++
                }
              }
            } else if (isHtmlLetter()) {
              getHtmlWord()
              style = yellow
              push(cache, style)
            } else {
              handle(white)
            }
          }
        } else {
          cache = token
          style = white
          push(cache, style)
          i++
        }
      }
    } else if (isNewLine(token)) {
      handle(line)
    } else if (token === ':') {
      handle(white)
      while (true) {
        token = source[i]
        if (!token) {
          break
        } else if (isSpace(token)) {
          handleSpace()
        } else if (isNewLine(token)) {
          handle(line)
          break
        } else if (isNumber(token) || token === '.') {
          getNumber()
          style = purple
          push(cache, style)
          // 单位 px / em / cm / % / s
          if (token === '%') {
            handle(red)
          } else if (token === 's') {
            handle(red)
          } else if (token === 'p' && source[i + 1] === 'x') {
            cache = 'px'
            style = red
            push(cache, style)
            i += 2
          } else if (token === 'e' && source[i + 1] === 'm') {
            cache = 'em'
            style = red
            push(cache, style)
            i += 2
          } else if (token === 'c' && source[i + 1] === 'm') {
            cache = 'cm'
            style = red
            push(cache, style)
            i += 2
          }
        } else if (isHtmlLetter()) {
          if (token === '-') {
            token = source[i + 1]
            if (isNumber(token) || token === '.') {
              token = '-'
              handle(purple)
              continue
            } else {
              token = '-'
            }
          }
          getHtmlWord()
          if (isCssValue()) {
            style = ryan
            push(cache, style)
          } else if (cache === 'important') {
            style = red
            push(cache, style)
          } else {
            style = white
            push(cache, style)
          }
        } else if (token === ';') {
          handle(white)
          break
        } else if (token === '#') {
          cache = match = token
          i++
          token = source[i]
          if (isHex(token)) {
            getHex()
            cache = match + cache
            style = purple
            push(cache, style)
          } else {
            style = white
            push(cache, style)
            i++
          }
        } else if (token === '!') {
          handle(red)
        } else {
          // ( ) ,
          handle(white)
        }
      }
    } else if (isSpace(token)) {
      handleSpace()
    } else if (isHtmlLetter()) {
      getHtmlWord()
      if (isTargetName()) {
        style = red
        push(cache, style)
      } else if (isCssKey()) {
        style = ryan + italic
        push(cache, style)
      } else {
        style = white
        push(cache, style)
      }
    } else if (token === '*') {
      handle(red)
    } else if (token === '-') {
      handle(purple)
    } else if (token === '@') {
      cache = token
      style = red
      i++
      while (true) {
        token = source[i]
        if (!token || isNewLine(token)) {
          cache && push(cache, style)
          break
        } else if (token === '{') {
          push(cache, style)
          break
        } else {
          cache += token
          i++
        }
      }
    } else {
      handle(white)
    }
  }

  return analysis
}

function analysisForMarkupCode () {
  function handleWord () {
    // tag attribute (name) = value
    style = green
    cache = token
    while ((token = source[++i])) {
      if (isHtmlLetter() || isNumber(token)) {
        cache += token
      } else {
        push(cache, style)
        break
      }
    }

    while (true) {
      token = source[i]
      if (isNewLine(token)) {
        handle(line)
      } else if (isSpace(token)) {
        handleSpace()
      } else {
        break
      }
    }

    if (token === '=') {
      cache = token
      // tag attribute name (=) value
      style = white
      i++
      push(cache, style)

      if (isSpace(token)) {
        handleSpace()
      }
      token = source[i]
      if (token === '"' || token === "'") {
        // attribute value
        style = yellow
        match = cache = token
        while ((token = source[++i])) {
          if (token === match) {
            cache += token
            push(cache, style)
            i++
            break
          } else if (isNewLine(token)) {
            push(cache, style)
            style = line
            cache = token
            i++
            push(cache, style)
          } else {
            cache += token
          }
        }
      } else {
        if (!(!token || isNewLine(token) || token === '>')) {
          style = yellow
          cache = token
          while (true) {
            token = source[++i]
            if (!token || isNewLine(token) || token === '>' || token === ' ') {
              push(cache, style)
              break
            } else {
              cache += token
            }
          }
        }
      }
    }
  }

  function handleInnerTag () {
    const endIndex = source.indexOf('</' + matchTag + '>', i)
    if (endIndex !== -1 && endIndex > i) {
      const preSource = source
      source = source.substring(i, endIndex)
      i = 0
      if (matchTag === 'style') {
        analysisForCSSCode()
      } else {
        analysisForSourceCode()
      }
      source = preSource
      i = endIndex
    }
  }

  let matchTag = ''
  let isEndTag = 0
  while (true) {
    token = source[i]
    if (!token) {
      break
    } else if (token === '<') {
      if (source[i + 1] === '!') {
        if (source[i + 2] === '-' && source[i + 3] === '-') {
          cache = '<!--'
          style = dark
          i += 4
          while (true) {
            token = source[i]
            if (!token) {
              cache && push(cache, style)
            } else if (
              token === '-' &&
              source[i + 1] === '-' &&
              source[i + 2] === '>'
            ) {
              cache += '-->'
              push(cache, style)
              i += 3
              break
            } else if (isNewLine(token)) {
              cache && push(cache, style)
              handle(line)
              cache = ''
            } else {
              cache += token
              i++
            }
          }
          continue
        }
      }

      handle(white)
      token = source[i]

      if (token === '!' || token === '?') {
        handle(white)
      } else if (token === '/') {
        handle(white)
        isEndTag = 1
      } else {
        isEndTag = 0
      }

      token = source[i]
      if (isHtmlLetter()) {
        // tag name
        getHtmlWord()
        if (isEndTag) {
          matchTag = ''
        } else {
          matchTag = cache
        }
        style = red
        push(cache, style)
        while ((token = source[i])) {
          if (token === '>') {
            // tag end
            handle(white)
            if (matchTag === 'script' || matchTag === 'style') {
              handleInnerTag()
            }
            break
          } else if (isSpace(token)) {
            handleSpace()
          } else if (token === '"' || token === "'") {
            // attribute value
            style = yellow
            cache = match = token
            while ((token = source[++i])) {
              if (token === match) {
                cache += token
                i++
                push(cache, style)
                break
              } else {
                cache += token
              }
            }
          } else if (isHtmlLetter() || isNumber(token)) {
            // tag inner word
            handleWord()
          } else if (isPunctuation(token)) {
            // for
            handle(white)
          } else if (isNewLine(token)) {
            handle(line)
          } else {
            handle(white)
          }
        }
      }
    } else if (isNewLine(token)) {
      handle(line)
    } else if (isSpace(token)) {
      handleSpace()
    } else {
      // inner html
      style = white
      cache = token
      while (true) {
        token = source[++i]
        if (!token || isNewLine(token) || token === '<') {
          push(cache, style)
          break
        } else {
          cache += token
        }
      }
    }
  }
  return analysis
}

function analysisForSourceCode () {
  function isRegExp () {
    let _i
    if (token === '/') {
      _i = i
      while (true) {
        token = source[--_i]
        if (isSpace(token)) {
          continue
        } else if (
          token === '=' ||
          token === ':' ||
          token === '(' ||
          token === '|' ||
          token === '?' ||
          isNewLine(token) ||
          !token
        ) {
          _i = i
          while ((token = source[++_i])) {
            if (isNewLine(token) || !token) {
              break
            } else if (token === '\\') {
              _i++
              continue
            } else if (token === '/') {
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
    if (token === '/' && source[i + 1] === '*') {
      cache = '/*'
      i += 2

      while (true) {
        token = source[i]
        if (!token) {
          cache && push(cache, style)
          break
        } else if (token === '*' && source[i + 1] === '/') {
          cache += '*/'
          push(cache, style)
          i += 2
          break
        } else if (isNewLine(token)) {
          style = dark
          cache && push(cache, style)
          handle(line)
          cache = ''
        } else {
          cache += token
          i++
        }
      }
    } else if (token === '/' && source[i + 1] === '/') {
      (cache = '//')
      i++
      style = dark
      while (true) {
        token = source[++i]
        if (!token) {
          push(cache, style)
          break
        } else if (isNewLine(token)) {
          push(cache, style)
          cache = token
          style = line
          push(cache, style)
          break
        } else {
          cache += token
        }
      }
      i++
    } else if (token === "'" || token === '"') {
      match = cache = token
      while (true) {
        token = source[++i]
        if (!token || isNewLine(token)) {
          cache && push(cache, style)
          break
        } else if (token === '\\') {
          style = yellow
          push(cache, style)
          cache = token + source[++i]
          style = purple
          push(cache, style)
          cache = ''
        } else if (token === match) {
          cache += token
          style = yellow
          push(cache, style)
          break
        } else {
          cache += token
        }
      }
      i++
    } else if (token === '/' || isLogistic(token)) {
      match = isRegExp()
      if (match === 1) {
        cache = '/'
        style = yellow
        push(cache, style)
        i++
        while (true) {
          token = source[i]
          if (!token || isNewLine(token)) {
            cache && push(cache, style)
          } else if (token === '\\') {
            style = purple
            cache = token + source[++i]
            push(cache, style)
            i++
          } else if (token === '/') {
            style = yellow
            cache = token
            push(cache, style)
            i++
            cache = ''
            while ((token = source[i])) {
              if (~'gi'.indexOf(token)) {
                style = red
                cache += token
                i++
              } else {
                break
              }
            }
            cache && push(cache, style)
            break
          } else if (isLogistic(token)) {
            handle(red)
          } else if (isLetter(token)) {
            style = yellow
            getWord()
            push(cache, style)
            cache = ''
          } else {
            handle(yellow)
          }
        }
      } else {
        // logic
        style = red
        cache = source[i]
        while ((token = source[++i])) {
          if (isLogistic(token)) {
            cache += token
          } else {
            push(cache, style)
            break
          }
        }
      }
    } else {
      handle(white)
    }
  }

  function handleNumberAndHex () {
    style = purple
    cache = token
    if (token === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
      // 0x 十六进制
      cache += source[++i]
      while (true) {
        token = source[++i]
        if (isHex(token)) {
          cache += token
        } else {
          push(cache, style)
          break
        }
      }
    } else {
      handleNumber()
    }
  }

  function handleFunction () {
    let len = analysis.length - 1
    if (len > -1) {
      token = analysis[len][0][0]
      if (isSpace(token)) {
        len--
        token = analysis[len][0][0]
      }
      if (token === ':' || token === '=') {
        len--
        token = analysis[len][0][0]
        if (isSpace(token)) {
          len--
          token = analysis[len][0][0]
        }
        if (isLetter(token)) {
          analysis[len][1] = 'green'
        }
      }
    }
    token = source[i]
    cache = 'function'
    style = ryan + italic
    push(cache, style)
  }

  while (true) {
    token = source[i]
    if (!token) {
      break
    } else if (isSpace(token)) {
      handleSpace()
    } else if (isNewLine(token)) {
      handle(line)
    } else if (isNumber(token)) {
      handleNumberAndHex()
    } else if (isLetter(token)) {
      getWord()
      if (cache === 'function') {
        handleFunction()
        if (isSpace(token)) {
          handleSpace()
        }
        if (isLetter(token)) {
          getWord()
          style = green
          push(cache, style)
          if (isSpace(token)) {
            handleSpace()
          }
        }
        if (token === '(') {
          handle(white)
          while (true) {
            token = source[i]
            if (isSpace(token)) {
              handleSpace()
            } else if (token === ',') {
              handle(white)
            } else if (isLetter(token)) {
              getWord()
              style = gold + italic
              push(cache, style)
            } else {
              break
            }
          }
        }
      } else {
        if (isVariable()) {
          style = ryan + italic
        } else if (isKeyword()) {
          style = red
        } else if (isParameter()) {
          style = gold + italic
        } else if (isNormal()) {
          style = ryan
        } else if (isConstant()) {
          style = purple
        } else {
          style = white

          if (token === '(') {
            style = ryan
          } else if (isSpace(token)) {
            while (true) {
              token = source[i + 1]
              if (isSpace(token)) {
                handleSpace()
              } else if (token === '(') {
                style = ryan
                break
              } else {
                break
              }
            }
          }
        }
        push(cache, style)
      }
    } else if (isPunctuation(token)) {
      handlePunctuation()
    } else {
      handle(white)
    }
  }
  return analysis
}

export function analysisForString (s, indent) {
  source = s
  if (indent) {
    const reg = new RegExp('^\\s{' + indent + '}')
    source = source
      .split(/\n|\r|(?:\r\n)/)
      .map(function (v) {
        return v.replace(reg, '')
      })
      .join('\n')
  }
  token = undefined
  style = undefined
  cache = undefined
  match = undefined
  i = 0
  analysis = []
  const lan = /^\s*</.test(source) ? 'html' : 'js'
  const ast = lan === 'html' ? analysisForMarkupCode() : analysisForSourceCode()
  return {
    ast,
    lan,
  }
}
