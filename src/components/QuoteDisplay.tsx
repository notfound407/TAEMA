import { useLayoutEffect, useRef, useState } from 'react'
import { quoteLines } from '../lib/quoteLines'
import { motion } from 'framer-motion'
import type { Quote } from '../data/quotes'
import { safeImage, safeLink } from '../lib/safeUrl'

export function QuoteDisplay({ quote, quiet }: { quote: Quote; quiet: boolean }) {
  const block = useRef<HTMLQuoteElement>(null)
  const text = '「' + quote.text + '」'
  const [lines, setLines] = useState([text])
  useLayoutEffect(() => {
    const el = block.current
    const canvas = document.createElement('canvas').getContext('2d')
    if (!el || !canvas) return
    function measure() {
      if (!el || !canvas || !el.isConnected || document.documentElement.hasAttribute('data-resizing')) return
      const css = getComputedStyle(el)
      canvas.font = [css.fontStyle, css.fontWeight, css.fontSize, css.fontFamily].join(' ')
      const next = quoteLines(text, el.getBoundingClientRect().width, line => canvas.measureText(line).width)
      setLines(old => old.length === next.length && old.every((line, i) => line === next[i]) ? old : next)
    }
    measure()
    let frame = 0
    const observer = new ResizeObserver(() => {
      if (document.documentElement.hasAttribute('data-resizing')) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    })
    observer.observe(document.documentElement)
    window.addEventListener('still-resize-end', measure)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('still-resize-end', measure)
      cancelAnimationFrame(frame)
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }, [text])
  const href = safeLink(quote.sourceUrl)
  const signature = safeImage(quote.signature)
  const author = signature ? <img src={signature} alt={quote.author} /> : quote.author
  return (
    <motion.figure initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: quiet ? 0 : 0.55, ease: 'easeInOut' }}>
      <blockquote ref={block} data-pair={lines.length === 2}>
        {lines.map((line, i) => <span key={i}>{line}</span>)}
      </blockquote>
      {author && <figcaption title={quote.source ?? quote.category}>
        {href ? <a href={href} target="_blank" rel="noopener noreferrer">{author}</a> : author}
        {quote.source && <> · {quote.source}</>}
      </figcaption>}
    </motion.figure>
  )
}
