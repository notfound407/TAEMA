import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

/** Never open a native IPC channel in either browser entry point. */
export const desktop = isTauri() ? getCurrentWindow() : null
