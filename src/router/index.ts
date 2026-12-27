import Detail from '@/views/Detail.vue'
import Overview from '@/views/Overview.vue'
import { syncRouteSeo } from '@/utils/seo'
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

// keep document metadata aligned with current client-side route
router.afterEach((to) => {
  syncRouteSeo(to)
})

export default router
