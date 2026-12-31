import { useEffect, useState } from 'react'
import { darkInk } from '../lib/videoLibrary'

/** Sample only the visible clock area, at low frequency and without saving frames. */
export function useVideoContrast(video: HTMLVideoElement | undefined, brightness: number, compact: boolean) {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    if (!video || !brightness) {
      setDark(false)
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 12
    canvas.height = 6
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    let disabled = false
    const sample = () => {
      if (disabled || document.hidden || video.readyState < 2 || !video.videoWidth || !video.clientHeight) return
      try {
        const scale = Math.max(video.clientWidth / video.videoWidth, video.clientHeight / video.videoHeight)
        const width = video.clientWidth / scale
        const height = video.clientHeight / scale
        const w = width * (compact ? .18 : .42)
        const h = height * (compact ? .12 : .22)
        const top = (video.videoHeight - height) / 2 + height * (compact ? .69 : .32)
        ctx.drawImage(video, (video.videoWidth - w) / 2, top, w, h, 0, 0, 12, 6)
        const data = ctx.getImageData(0, 0, 12, 6).data
        let total = 0
        for (let i = 0; i < data.length; i += 4) {
          total += data[i] * .2126 + data[i + 1] * .7152 + data[i + 2] * .0722
        }
        setDark(previous => darkInk(total / 72, brightness, previous))
      } catch {
        disabled = true
        setDark(false)
      }
    }
    sample()
    const timer = window.setInterval(() => { if (!video.paused) sample() }, 2000)
    video.addEventListener('seeked', sample)
    video.addEventListener('loadeddata', sample)
    window.addEventListener('still-resize-end', sample)
    return () => {
      clearInterval(timer)
      video.removeEventListener('seeked', sample)
      video.removeEventListener('loadeddata', sample)
      window.removeEventListener('still-resize-end', sample)
    }
  }, [video, brightness, compact])
  return dark
}
