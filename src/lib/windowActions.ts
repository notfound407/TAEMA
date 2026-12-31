interface MinimizeTarget {
  hide: () => Promise<void>
  minimize: () => Promise<void>
}

export async function minimizeWindow(window: MinimizeTarget, tray: boolean) {
  if (tray) {
    try {
      await window.hide()
      return
    } catch {
      // Fall through to a normal taskbar minimize.
    }
  }
  await window.minimize()
}
