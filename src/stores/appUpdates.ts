import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const messages = {
  idle: '',
  checking: 'Checking for updates…',
  slow: 'Still checking for updates…',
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
    ['checking', 'slow', 'installing', 'downloading', 'applying'].includes(state.value),
  )
  const ready = computed(() => ['ready', 'applying', 'retry'].includes(state.value))
  const current = computed(() => state.value === 'current')
  const slow = computed(() => state.value === 'slow')
  const files = ref<{ completed: number; total: number }>()
  const progress = computed(() =>
    state.value === 'downloading' || state.value === 'installing' ? files.value : undefined,
  )
  const dismissed = ref(false)
  const lastChecked = ref<Date>()
  let registration: ServiceWorkerRegistration | undefined
  let installing: ServiceWorker | null = null

  function watchInstall() {
    const worker = registration?.installing
    if (!worker || worker === installing) return
    installing = worker
    files.value = undefined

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
        state.value = navigator.onLine ? 'error' : 'offline'
      }
    })
  }

  async function check() {
    if (!supported || busy.value || ready.value) return
    state.value = 'checking'
    // a browser update check cannot be cancelled, so leave it running in the background
    const timer = window.setTimeout(() => {
      if (state.value === 'checking') state.value = 'slow'
    }, 5000)

    try {
      if (!registration) {
        const scope = import.meta.env.BASE_URL
        registration = await navigator.serviceWorker.register(`${scope}sw.js`, {
          scope,
          updateViaCache: 'none',
        })
        registration.addEventListener('updatefound', watchInstall)
      }

      if (registration.waiting) {
        state.value = 'ready'
        return
      }
      if (registration.installing) return watchInstall()
      if (!navigator.onLine) {
        state.value = 'offline'
        return
      }

      await registration.update()
      lastChecked.value = new Date()
      if (registration.installing) watchInstall()
      else if (registration.waiting) state.value = 'ready'
      else if (state.value === 'checking' || slow.value) {
        state.value = 'current'
      }
    } catch {
      if (state.value === 'checking' || slow.value) {
        state.value = navigator.onLine ? 'error' : 'offline'
      }
    } finally {
      window.clearTimeout(timer)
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

    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type !== 'PRECACHE_PROGRESS' || !installing || event.source !== installing)
        return
      const { completed, total } = event.data
      files.value = { completed, total }
    })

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

  return {
    supported,
    status,
    busy,
    ready,
    current,
    slow,
    progress,
    dismissed,
    lastChecked,
    start,
    check,
    apply,
  }
})
