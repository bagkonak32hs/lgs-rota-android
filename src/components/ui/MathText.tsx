import { Fragment } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

interface MathTextProps {
  text: string
  className?: string
}

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g

function renderKatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: false,
    })
  } catch {
    return expr
  }
}

/**
 * Metin içindeki $...$, $$...$$, \(...\), \[...\] matematik ifadelerini KaTeX ile render eder.
 */
export function MathText({ text, className }: MathTextProps) {
  if (!text) return null
  const parts = text.split(MATH_TOKEN_RE)
  if (parts.length === 1) {
    return <span className={className}>{text}</span>
  }

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const html = renderKatex(part.slice(2, -2).trim(), true)
          return <span key={idx} className="block my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
        }
        if (part.startsWith('\\[') && part.endsWith('\\]')) {
          const html = renderKatex(part.slice(2, -2).trim(), true)
          return <span key={idx} className="block my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
        }
        if (part.startsWith('\\(') && part.endsWith('\\)')) {
          const html = renderKatex(part.slice(2, -2).trim(), false)
          return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const html = renderKatex(part.slice(1, -1).trim(), false)
          return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />
        }
        return <Fragment key={idx}>{part}</Fragment>
      })}
    </span>
  )
}
