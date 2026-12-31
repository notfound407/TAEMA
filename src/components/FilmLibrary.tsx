import { Action, Field } from './ui/Options'
import { ArrowRight, Check, Pencil, Play, Star, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { BiliAccount } from './BiliAccount'
import { useFavorites } from '../hooks/useFavorites'
import { TITLE_LIMIT, withFavorite } from '../lib/favorites'
import { formatTime } from '../lib/format'
import { parseFilm, watchUrl, type Film } from '../lib/youtube'

interface Props {
  choose: (film: Film) => void
  current?: Film
}

function details(film: Film) {
  return [film.platform, film.part && film.part > 1 ? 'P' + film.part : '',
    film.start ? formatTime(film.start * 1000) : ''].filter(Boolean).join(' · ')
}

export function FilmLibrary({ choose, current }: Props) {
  const { items, commit } = useFavorites()
  const [value, setValue] = useState('')
  const [name, setName] = useState('')
  const [action, setAction] = useState<{ url: string; kind: 'edit' | 'delete' }>()
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState('')
  const input = parseFilm(value)
  const candidate = value.trim() ? input : current
  const saved = candidate && items.find(item => watchUrl(item) === watchUrl(candidate))
  const offline = location.protocol === 'file:'
  function save(next: Film[], status: string) {
    if (!commit(next)) {
      setMessage('無法寫入本機儲存空間，變更未儲存。')
      return
    }
    setAction(undefined)
    setName('')
    setMessage(status)
  }
  return <div className="film-library">
    <h2>線上影片 <small>{offline ? '需要本機伺服器' : 'YouTube · Bilibili'}</small></h2>
    {offline ? <a href="http://127.0.0.1:5175/" target="_blank" rel="noopener noreferrer">
      啟動本機伺服器後，開啟網頁版管理收藏</a> : <>
      <form className="film-import" onSubmit={e => {
        e.preventDefault()
        if (!input) { setMessage('請貼上完整影片網址。若是 b23.tv 短網址，請先在瀏覽器開啟，再複製網址列。'); return }
        choose(saved ?? input)
      }}>
        <Field>
          <input type="text" inputMode="url" aria-label="影片網址" placeholder="貼上 YouTube 或 Bilibili 網址"
            autoComplete="off" spellCheck={false} maxLength={4096} value={value}
            onChange={e => { setValue(e.currentTarget.value); setName(''); setMessage(''); setAction(undefined) }} />
          <Action type="submit" disabled={!value.trim()}>匯入 <ArrowRight /></Action>
        </Field>
        {candidate && <small>{input ? '' : '目前播放 · '}{details(candidate)}{saved ? ' · 已收藏' : ''}</small>}
      </form>
      {candidate && !saved && <form className="film-import" onSubmit={e => {
        e.preventDefault()
        save(withFavorite(items, candidate, name), '已加入收藏')
      }}>
        <Field>
          <input aria-label="收藏名稱" placeholder={'自訂名稱 · ' + candidate.title} maxLength={TITLE_LIMIT}
            value={name} onChange={e => setName(e.currentTarget.value)} />
          <Action type="submit"><Star />收藏</Action>
        </Field>
      </form>}
      <BiliAccount film={candidate} />
      {message && <small role="status">{message}</small>}
      <h2 className="favorites-title">我的收藏 <small>{items.length} 部</small></h2>
      {!items.length && <small>貼上影片網址即可收藏，下次開啟時仍會保留。</small>}
      {items.map(film => {
        const url = watchUrl(film)
        const active = current && watchUrl(current) === url
        if (action?.url === url) {
          const deleting = action.kind === 'delete'
          return <form className="favorite-row editing" key={url} onSubmit={e => {
            e.preventDefault()
            if (deleting) save(items.filter(item => watchUrl(item) !== url), '已刪除收藏')
            else if (draft.trim()) save(withFavorite(items, film, draft), '已更新名稱')
          }}>
            {deleting ? <span>刪除「{film.title}」？</span> :
              <input aria-label="重新命名" autoFocus onFocus={e => e.target.select()} maxLength={TITLE_LIMIT}
                value={draft} onChange={e => setDraft(e.currentTarget.value)} />}
            <Action type="submit" aria-label={deleting ? '確認刪除' : '儲存名稱'} disabled={!deleting && !draft.trim()}>
              {deleting ? <Trash2 /> : <Check />}
            </Action>
            <Action type="button" aria-label="取消" onClick={() => setAction(undefined)}><X /></Action>
          </form>
        }
        return <div className="favorite-row" key={url} data-active={!!active}>
          <Action className="favorite-play" title={film.title} aria-label={film.title} onClick={() => choose(film)}>
            <Play /><span><strong>{film.title}</strong><small>{details(film)}{active ? ' · 播放中' : ''}</small></span>
          </Action>
          <Action title="重新命名" aria-label={'重新命名 ' + film.title}
            onClick={() => { setDraft(film.title); setAction({url, kind:'edit'}); setMessage('') }}><Pencil /></Action>
          <Action title="刪除收藏" aria-label={'刪除 ' + film.title}
            onClick={() => { setAction({url, kind:'delete'}); setMessage('') }}><Trash2 /></Action>
        </div>
      })}
    </>}
  </div>
}
