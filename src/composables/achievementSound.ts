import { readonly, ref } from 'vue'

const KEY = 'achievement-sound'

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

export const useAchievementSound = () => {
  soundOn.value = readChoice()
  return { soundOn: readonly(soundOn), setSound }
}
