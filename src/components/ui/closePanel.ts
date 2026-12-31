/** Keep the dialog and native player bounds in place through the short exit. */
export function closePanel(host: HTMLElement | null, finish: () => void) {
  const panel = host?.querySelector<HTMLElement>('.panel')
  if (!panel || panel.closest('[data-reduced=true], [data-basic=true]')) return finish()
  if (panel.classList.contains('leaving')) return
  panel.classList.add('leaving')
  const complete = () => {
    if (panel.isConnected) finish()
  }
  const exit = panel.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'leave')
  if (exit) void exit.finished.then(complete, complete)
  else complete()
}
