import { readonly, ref } from 'vue'

import soundUrl from '@/assets/achievements/achievement-sound.wav'

const KEY = 'achievement-sound'
const VOLUME = 0.45

let player: HTMLAudioElement | null = null

const soundOn = ref(true)

const readChoice = (): boolean => {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

const setSound = (on: boolean) => {
  soundOn.value = on
  try {
    if (on) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, 'off')
  } catch {}
}

export const playAchievementSound = () => {
  if (!readChoice()) return
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  player ??= new Audio(soundUrl)
  player.volume = VOLUME
  player.currentTime = 0
  player.play().catch(() => undefined)
}

export const useAchievementSound = () => {
  soundOn.value = readChoice()
  return { soundOn: readonly(soundOn), setSound }
}
