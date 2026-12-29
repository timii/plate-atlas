import Detail from '@/views/Detail.vue'
import Overview from '@/views/Overview.vue'
import { syncRouteSeo } from '@/utils/seo'
import { normalizeCountryCode } from '@/utils/favoriteStorage'
import { ukraineArea } from '@/utils/countryCode'
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    // reset route changes to top so detail pages do not inherit overview scroll position
    if (savedPosition) {
      return savedPosition
    }

    // The detail page positions this anchor once the country gallery has loaded.
    if (to.name === 'detail' && to.hash === '#plate-examples') return false

    if (to.name === 'overview' && to.hash.startsWith('#country-')) {
      const row = document.getElementById(to.hash.slice(1))
      if (row) {
        row.focus({ preventScroll: true })
        return { el: row, top: window.innerHeight / 3 }
      }
    }

    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      redirect: '/overview',
    },
    {
      path: '/overview',
      name: 'overview',
      component: Overview,
    },
    {
      path: '/map/:code?',
      name: 'map',
      component: () => import('@/views/PlateMap.vue'),
    },
    {
      path: '/overview/:code',
      name: 'detail',
      component: Detail,
    },
  ],
})

// Old district outlines that no longer have an equivalent in the current layer.
const formerShapes: Record<string, Record<string, string>> = {
  gh: { 'GHA-2159': 'BA' },
  lar: {
    0: '17',
    2: '20',
    3: '15',
    5: '12',
    7: '32',
    8: '7',
    9: '3',
    11: '5',
    12: '4',
    13: '49',
    15: '18',
    16: '8',
    20: '1',
  },
}
router.beforeEach((to) => {
  const country = normalizeCountryCode(String(to.params.code ?? ''))
  if (country === 'ua' && typeof to.query.area === 'string') {
    const area = ukraineArea(to.query.area)
    if (area !== to.query.area)
      return { path: to.path, query: { ...to.query, area }, hash: to.hash }
  }

  const shape = to.query.shape
  if (to.name !== 'map' || typeof shape !== 'string' || to.query.area) return
  const redirects = formerShapes[country]
  if (redirects && Object.hasOwn(redirects, shape)) {
    return {
      path: to.path,
      query: { ...to.query, shape: undefined, area: redirects[shape] },
      hash: to.hash,
    }
  }
})

// keep document metadata aligned with current client-side route
router.afterEach((to) => {
  syncRouteSeo(to)
})

export default router
