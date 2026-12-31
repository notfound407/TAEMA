import { currentRelease, releases } from '../data/releases'
import { Action, Field, Heading, Picker } from './ui/Options'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ChevronDown, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { quotes } from '../data/quotes'
import type { useQuoteLibrary } from '../hooks/useQuoteDeck'
import { authorLimit, customQuote, textLimit } from '../lib/quoteLibrary'

export type QuoteStore = ReturnType<typeof useQuoteLibrary>

function Pages({ rows, name }: { rows: ReactNode[]; name: string }) {
  const [page, jump] = useState(0)
  const count = Math.ceil(rows.length / 10)
  const current = Math.max(0, Math.min(page, count - 1))
  return <>
    {count > 1 && <div className="verse-pages">
      <Action aria-label="上一頁" disabled={!current} onClick={() => jump(current - 1)}><ChevronLeft /></Action>
      <Picker label={name + '跳頁'} value={String(current)} change={v => jump(Number(v))}
        options={Array.from({ length: count }, (_, i) => ({
          value: String(i), label: '第 ' + (i + 1) + ' 頁 · ' + (i * 10 + 1) + '–' + Math.min(rows.length, i * 10 + 10) + ' 句',
        }))} />
      <Action aria-label="下一頁" disabled={current === count - 1} onClick={() => jump(current + 1)}><ChevronRight /></Action>
    </div>}
    <ul className="verses" key={current}>{rows.slice(current * 10, current * 10 + 10)}</ul>
  </>
}

export function QuoteEditor({ store }: { store: QuoteStore }) {
  const { entries, library, save, error } = store
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')
  const [pending, setPending] = useState('')
  const { custom, hidden } = library
  return <section>
    <details className="fold">
      <Heading>首頁詞條 <small>{entries.length} 則輪播</small><ChevronDown /></Heading>
      <form className="verse-form" onSubmit={event => {
        event.preventDefault()
        if (!text.trim()) return
        if (save({ ...library, custom: [customQuote(text, author), ...custom] })) {
          setText('')
          setAuthor('')
          setPending('')
        }
      }}>
        <Field><textarea aria-label="詞條內容" placeholder="寫下想在首頁看見的句子" rows={3}
          maxLength={textLimit} value={text} onChange={e => setText(e.target.value.replace(/[\r\n]+/g, ' '))} /></Field>
        <small>{text.length} / {textLimit}</small>
        <Field><input aria-label="署名" placeholder="署名（選填）" maxLength={authorLimit}
          value={author} onChange={e => setAuthor(e.target.value)} /></Field>
        <Action disabled={!text.trim()}><Plus />新增</Action>
      </form>
      {error && <p role="alert">無法儲存詞條，請檢查本機儲存空間。</p>}
      <small>{entries.length ? '每 30 秒隨機換句，縮小計時器時隱藏。' : '目前沒有詞條，首頁將留白。'}</small>
      <Pages name="首頁詞條" key={custom[0]?.id} rows={entries.map(q => <li key={q.id}>
          <div>{q.text}<small>{[q.author, q.source].filter(Boolean).join(' · ') || '自訂'}</small></div>
          {pending === q.id ? <div className="confirm">
            <Action onClick={() => setPending('')}>取消</Action>
            <Action onClick={() => {
              if (save({ ...library, custom: custom.filter(item => item.id !== q.id) })) setPending('')
            }}>確認刪除</Action>
          </div> : <Action aria-label={'刪除詞條 ' + q.text} onClick={() => {
            if (custom.includes(q)) setPending(q.id)
            else save({ ...library, hidden: [...hidden, q.id] })
          }}><Trash2 /></Action>}
        </li>)} />
      {!!hidden.length && <details className="fold">
        <Heading>已移除的內建詞條 <small>{hidden.length} 則</small><ChevronDown /></Heading>
        <Pages name="已移除詞條" rows={quotes.filter(q => hidden.includes(q.id)).map(q => <li key={q.id}>
            <div>{q.text}<small>{q.author}</small></div>
            <Action aria-label={'還原詞條 ' + q.text} onClick={() =>
              save({ ...library, hidden: hidden.filter(id => id !== q.id) })}><RotateCcw /></Action>
          </li>)} />
      </details>}
    </details>
  </section>
}

export function ReleaseNotes() {
  return <section aria-label="版本日誌">
    <details className="fold">
      <Heading>版本日誌 <small>{currentRelease.version} {currentRelease.stage}</small><ChevronDown /></Heading>
      <div className="changes">
        {releases.map(({ version, title, notes }) => (
          <details className="fold" key={version}>
            <Heading><span>{version}</span><span>{title}</span><ChevronDown /></Heading>
            <div>{notes.map(({ stage, text }) => (
              <p key={stage ?? version}>{stage && <strong>{stage}</strong>}{text}</p>
            ))}</div>
          </details>
        ))}
      </div>
    </details>
    <small className="release-label">STILL FOCUS_{currentRelease.version}_d{currentRelease.date} · {currentRelease.stage}</small>
  </section>
}
