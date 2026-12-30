import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const messages = {
  idle: '',
  checking: 'Checking for updates…',
  installing: 'Preparing for offline use…',
  downloading: 'Downloading update…',
  current: 'Up to date',
  ready: 'Update ready',
  applying: 'Updating…',
  retry: 'Update paused. Try again.',
  offline: 'Offline. Reconnect to check for updates.',
  error: 'Update failed. Try again.',
}

export const useAppUpdatesStore = defineStore('appUpdates', () => {
  const supported = import.meta.env.PROD && 'serviceWorker' in navigator
  const state = ref<keyof typeof messages>('idle')
  const status = computed(() => messages[state.value])
  const busy = computed(() =>
    ['checking', 'installing', 'downloading', 'applying'].includes(state.value),
  )
  const ready = computed(() => ['ready', 'applying', 'retry'].includes(state.value))
  const current = computed(() => state.value === 'current')
  const dismissed = ref(false)
  const lastChecked = ref<Date>()
  let registration: ServiceWorkerRegistration | undefined
  let installing: ServiceWorker | null = null

  function watchInstall() {
    const worker = registration?.installing
    if (!worker || worker === installing) return
    installing = worker

    // a first install makes the app available offline without prompting for a reload
    const isUpdate = Boolean(registration?.active)
    state.value = isUpdate ? 'downloading' : 'installing'

    worker.addEventListener('statechange', () => {
      if (worker !== installing) return
      if (worker.state === 'installed' && isUpdate) {
        dismissed.value = false
        state.value = 'ready'
      } else if (worker.state === 'activated' && !isUpdate) {
        lastChecked.value = new Date()
        state.value = 'current'
      } else if (
        worker.state === 'redundant' &&
        !registration?.installing &&
        !registration?.waiting
      ) {
        state.value = 'error'
      }
    })
  }

  async function check() {
    if (!supported || busy.value || ready.value) return
    state.value = 'checking'

    try {
      if (!registration) {
        const scope = import.meta.env.BASE_URL
        registration = await navigator.serviceWorker.register(`${scope}sw.js`, {
          scope,
          updateViaCache: 'none',
        })
        registration.addEventListener('updatefound', watchInstall)
        watchInstall()
      }

      if (registration.waiting) {
        state.value = 'ready'
        return
      }
      if (registration.installing) return
      if (!navigator.onLine) {
        state.value = 'offline'
        return
      }

      await registration.update()
      lastChecked.value = new Date()
      if (!registration.installing && !registration.waiting && state.value === 'checking') {
        state.value = 'current'
      }
    } catch {
      state.value = navigator.onLine ? 'error' : 'offline'
    }
  }

  function apply() {
    const worker = registration?.waiting
    if (!worker) {
      state.value = 'error'
      return
    }

    state.value = 'applying'
    worker.postMessage({ type: 'SKIP_WAITING' })

    // let the user retry if the browser leaves the new worker waiting
    window.setTimeout(() => {
      if (state.value === 'applying' && registration?.waiting === worker) state.value = 'retry'
    }, 8000)
  }

  function start() {
    if (!supported) return

    let controlled = Boolean(navigator.serviceWorker.controller)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (controlled) window.location.reload()
      controlled = true
    })

    function checkWhileVisible() {
      if (document.visibilityState === 'visible') check()
    }

    document.addEventListener('visibilitychange', checkWhileVisible)
    window.addEventListener('online', checkWhileVisible)
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) checkWhileVisible()
    })
    window.setInterval(checkWhileVisible, 60 * 60 * 1000)
    check()
  }

  return { supported, status, busy, ready, current, dismissed, lastChecked, start, check, apply }
})
