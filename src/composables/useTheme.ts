import { ref, watch, onMounted, onUnmounted } from 'vue'

const STORAGE_KEY = 'theme-preference'

const isDark = ref(false)
const preference = ref<'dark' | 'light' | 'system'>('system')

let mediaQuery: MediaQueryList | null = null

function updateClass() {
  if (isDark.value) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

function resolveSystemTheme(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyPreference() {
  if (preference.value === 'system') {
    isDark.value = resolveSystemTheme()
  } else {
    isDark.value = preference.value === 'dark'
  }
  updateClass()
}

function init() {
  if (typeof window === 'undefined') return

  const saved = localStorage.getItem(STORAGE_KEY) as 'dark' | 'light' | 'system' | null
  preference.value = saved || 'system'
  applyPreference()

  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', onSystemChange)
}

function onSystemChange(e: MediaQueryListEvent) {
  if (preference.value === 'system') {
    isDark.value = e.matches
    updateClass()
  }
}

watch(isDark, () => {
  updateClass()
})

export function useTheme() {
  onMounted(() => {
    if (!mediaQuery) init()
  })

  onUnmounted(() => {
    if (mediaQuery) {
      mediaQuery.removeEventListener('change', onSystemChange)
    }
  })

  function toggle() {
    // Cycle: system -> light -> dark -> system
    if (preference.value === 'system') {
      preference.value = 'light'
    } else if (preference.value === 'light') {
      preference.value = 'dark'
    } else {
      preference.value = 'system'
    }

    localStorage.setItem(STORAGE_KEY, preference.value)
    applyPreference()
  }

  return {
    isDark,
    preference,
    toggle,
  }
}
