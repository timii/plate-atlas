<script setup lang="ts">
import Header from './components/header/Header.vue'
</script>

<template>
  <Header></Header>
  <main class="app-main">
    <RouterView></RouterView>
  </main>
</template>

<style scoped>
.app-main {
  min-height: 100vh;
  padding: 0 var(--atlas-page-gutter) 0;
}

/* The map and its lookup panel share the space left by the actual header. */
:global(#app:has(.map-page)) {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100dvh;
}

.app-main:has(> .map-page) {
  min-height: 0;
  min-width: 0;
}

@media (max-width: 760px) {
  .app-main {
    padding-bottom: var(--atlas-mobile-nav-height);
  }
}
</style>
