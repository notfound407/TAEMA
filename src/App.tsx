import { useGlassStartup } from './hooks/useGlassStartup'
import { VideoPanel } from './components/VideoSettings'
import { Splash } from './components/Splash'
import { AmbientDock, useAmbientSound } from './components/AmbientDock'
import { closePanel } from './components/ui/closePanel'
import { AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { FocusTimer } from './components/FocusTimer'
import { OnlineScene } from './components/OnlineScene'
import { Navigation } from './components/Navigation'
import { QuoteDisplay } from './components/QuoteDisplay'
import { SessionModes } from './components/SessionModes'
import { SettingsPanel } from './components/SettingsPanel'
import { TimerControls } from './components/TimerControls'
import { LensStrength, LiquidControls } from './components/ui/Glass'
import { VideoControls } from './components/VideoControls'
import { NowPlaying } from './components/NowPlaying'
import type { MusicStatus } from './lib/music'
import { useBackground } from './hooks/useBackground'
import { useCompletionAlerts } from './hooks/useCompletionAlerts'
import { useFullscreen } from './hooks/useFullscreen'
import { useImmersion } from './hooks/useImmersion'
import { useQuoteDeck, useQuoteLibrary } from './hooks/useQuoteDeck'
import { useVideoContrast } from './hooks/useVideoContrast'
import { useTimer } from './hooks/useTimer'
import { desktop } from './lib/desktop'
import { paletteInk } from './lib/palette'
import { formatTime } from './lib/format'
import { MODE_LABEL } from './lib/timerReducer'
import { films, readFilm, type Film } from './lib/youtube'

const TITLE = 'STILL / FOCUS'

export default function App() {
  const timer = useTimer()
  const [musicStatus, setMusicStatus] = useState<MusicStatus>('waiting')
  const { state, dispatch, prefs, updatePrefs } = timer
  const [film, setFilm] = useState(() => readFilm(new URL(location.href)))
  const { status, mode, remainingMs, endAt, nextMode } = state
  const { compactTimer, glassStrength } = prefs
  const fullscreen = useFullscreen()
  const reduced = useReducedMotion()
  const [splash, setSplash] = useState(() => prefs.splash && !film)
  const dismissSplash = useCallback(() => setSplash(false), [])
  const quiet = prefs.reduceMotion || !!reduced
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<'timer' | 'settings' | 'background' | null>(null)
  const glass = useGlassStartup(prefs.advancedGlass, (splash && !panel) || quiet || glassStrength === 0,
    advancedGlass => updatePrefs({ advancedGlass }))
  const active = status === 'running' || status === 'paused'
  const background = useBackground(mode, quiet, !!film)
  const local = background.showLocal && !!background.media.selected && background.media.status !== 'error'
  const { gradient, angle, colorA, colorB } = prefs
  const paint = gradient ? `linear-gradient(${angle}deg, ${colorA}, ${colorB})` : colorA
  const videoDark = useVideoContrast(film || !local ? undefined : background.player.element, prefs.brightness, compactTimer)
  const ink = paletteInk(prefs)
  const dark = local ? videoDark : !film && ink(.5, compactTimer ? .74 : .43)
  useCompletionAlerts(state.completion, prefs, background.player.duck)

  useEffect(() => {
    document.title = active ? `${formatTime(remainingMs)} · ${MODE_LABEL[mode]} — ${TITLE}` : TITLE
  }, [active, mode, remainingMs])

  useEffect(() => {
    if (!desktop) return
    let cancelled = false
    void desktop.setAlwaysOnTop(prefs.alwaysOnTop).catch(() => {
      if (!cancelled && prefs.alwaysOnTop) updatePrefs({ alwaysOnTop: false })
    })
    return () => { cancelled = true }
  }, [prefs.alwaysOnTop, updatePrefs])

  const onPrimary = useCallback(() => {
    const now = Date.now()
    if (status === 'idle') dispatch({ type: 'start', now })
    else if (status === 'running') dispatch({ type: 'pause', now, expectedEndAt: endAt })
    else if (status === 'paused') dispatch({ type: 'resume', now })
    else dispatch({ type: 'startNext', now })
  }, [dispatch, status, endAt])
  const sound = useAmbientSound(prefs, updatePrefs)
  const [soundOpen, setSoundOpen] = useState(false)
  const view = useImmersion(prefs.autoHide, splash || soundOpen || panel !== null || !!film, onPrimary, fullscreen.toggle, background.player.mute, fullscreen.active)
  const library = useQuoteLibrary()
  const quote = useQuoteDeck(!film && !compactTimer && view.quote, library.entries)
  const show = (target: 'timer' | 'settings' | 'background') => {
    setSoundOpen(false)
    setPanel(target)
    dialog.current?.showModal()
  }
  const dismiss = () => closePanel(dialog.current, () => dialog.current?.close())
  function chooseFilm(next: Film | null) {
    dialog.current?.close()
    setPanel(null)
    view.setLevel('Standard')
    setFilm(next)
    const url = new URL(location.href)
    if (next && films.includes(next)) url.searchParams.set('youtube', next.id)
    else url.searchParams.delete('youtube')
    history.replaceState(history.state, '', url)
  }
  const controls = (
    <TimerControls
      online={!!film}
      visible={!!film || view.controls}
      status={status}
      nextLabel={nextMode ? MODE_LABEL[nextMode].toLowerCase() : null}
      onPrimary={onPrimary}
      onReset={() => dispatch({ type: 'reset', now: Date.now(), expectedEndAt: endAt })}
      onSkip={() => dispatch({ type: 'skip', now: Date.now(), expectedEndAt: endAt })}
    />
  )
  const appearance = {
    '--scale': prefs.timerScale / 100,
    '--intensity': glassStrength / 50,
    '--light': prefs.brightness / 100,
    '--wave-a': colorA,
    '--wave-b': colorB,
    '--wave-axis': angle + 'deg',
    '--quote-ink': ink(.5, .69) ? '#10212f' : '#f5f9fc',
    '--brand-ink': ink(.08, .07) ? '#10212f' : '#f5f9fc',
    '--window-ink': ink(.94, .07) ? '#10212f' : '#f5f9fc',
  } as CSSProperties

  return (
    <MotionConfig reducedMotion={quiet ? 'always' : 'user'}>
      <LiquidControls.Provider value={glass.active && glassStrength > 0 && !quiet}>
        <LensStrength.Provider value={glassStrength * .52}>
          <main className="scene" data-liquid={glass.active} data-desktop={!!desktop} style={appearance} data-compact={compactTimer} data-basic={glassStrength === 0}
            data-tint={ink(.5, .5) || ink(.5, .91) || ink(.5, .12) || ink(.08, .91) || ink(.92, .08)}
            data-ink={dark ? 'dark' : 'light'} data-media={film ? 'online' : local ? background.media.status : 'color'} data-reduced={quiet} data-view={view.level} data-controls={view.controls}
            onClick={event => { if (event.target === event.currentTarget) view.setLevel('Standard') }}>
            {!film && <div aria-hidden="true" className="paint" data-waves={gradient && prefs.waves && !quiet && !local} style={{ background: paint }} />}
            <div className="backdrop-media" aria-hidden="true" ref={background.host} hidden={!!film || !local} />
            {film ? (
              <OnlineScene sound={sound} film={film} choose={chooseFilm} timer={timer} fullscreen={fullscreen} onPrimary={onPrimary}>
                {controls}
              </OnlineScene>
            ) : <>
              <Navigation minutes={state.durations.focus} locked={status !== 'idle'}
                preset={minutes => { dispatch({ type: 'setMode', mode: 'focus' }); dispatch({ type: 'setDuration', mode: 'focus', minutes }) }}
                compact={compactTimer} shrink={() => updatePrefs({ compactTimer: !compactTimer })}
                level={view.level} selectLevel={view.setLevel} tray={prefs.minimizeToTray} visible={view.controls} open={!!panel} show={() => show('settings')} fullscreen={fullscreen}>
                {desktop && prefs.showMusic && <NowPlaying status={setMusicStatus} />}
              </Navigation>
              <SessionModes mode={mode} visible={view.controls} locked={active}
                onMode={value => dispatch({ type: 'setMode', mode: value })} />
              <FocusTimer quiet={quiet} state={state} visible={view.timer} controls={view.controls} edit={() => show('timer')} />
              {!compactTimer && (
                <div className="quote" inert={!view.quote} aria-hidden={!view.quote}>
                  <AnimatePresence mode="wait" initial={false}>
                    {quote && <QuoteDisplay key={quote.id} quote={quote} quiet={quiet} />}
                  </AnimatePresence>
                </div>
              )}
              {controls}
              <VideoControls visible={view.controls} background={background} show={() => show('background')} />
              <AmbientDock sound={sound} localVideo={!!(background.showLocal && background.media.selected)}
                visible={view.controls} open={soundOpen} setOpen={setSoundOpen} />
              <dialog id="settings" aria-label={panel === 'background' ? '背景影片' : '設定'} ref={dialog}
                onCancel={event => { event.preventDefault(); dismiss() }}
                onClose={() => { if (!dialog.current?.open) setPanel(null) }}
                onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
                {panel === 'background' ? <VideoPanel background={background} chooseFilm={chooseFilm} close={dismiss} />
                : panel && <SettingsPanel state={state} prefs={prefs} updatePrefs={updatePrefs} dispatch={dispatch}
                  fullscreen={fullscreen} local={{ library, musicStatus, preview: () => setSplash(true), glassHint: glass.hint, advancedGlass: glass.checked, setAdvancedGlass: glass.toggle, background }}
                  editTime={panel === 'timer'} close={dismiss} />}
              </dialog>
            </>}
          </main>
          {splash && <Splash light={prefs.lightSplash} quiet={quiet} done={dismissSplash} />}
        </LensStrength.Provider>
      </LiquidControls.Provider>
    </MotionConfig>
  )
}
