<script setup lang="ts">
import { useAppUpdatesStore } from '@/stores/appUpdates'

defineProps<{ notice?: boolean }>()
const updates = useAppUpdatesStore()
const checkedFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
</script>

<template>
  <div class="app-update" :class="{ ready: updates.ready }">
    <div class="message">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path v-if="updates.current" d="m5 12 4.5 4.5L19 7" />
        <path v-else d="M20 5v5h-5M4 19v-5h5M4.6 9a8 8 0 0 1 15.1.5M19.4 15a8 8 0 0 1-15.1-.5" />
      </svg>
      <div class="details">
        <p class="status" role="status">{{ updates.status }}</p>
        <p v-if="updates.ready">Plate Atlas will reload on this page.</p>
        <p v-else-if="updates.slow">You can close this dialog while the check continues.</p>
        <label v-else-if="updates.progress" class="progress">
          {{ updates.progress.completed }} of {{ updates.progress.total }}
          {{ updates.progress.total === 1 ? 'file' : 'files' }}
          <progress :value="updates.progress.completed" :max="updates.progress.total" />
        </label>
        <p v-else-if="updates.lastChecked">
          Last checked {{ checkedFormat.format(updates.lastChecked) }}
        </p>
      </div>
    </div>
    <div class="actions">
      <button
        v-if="notice"
        type="button"
        :disabled="updates.busy"
        @click="updates.dismissed = true"
      >
        Later
      </button>
      <button
        type="button"
        :disabled="updates.busy"
        @click="updates.ready ? updates.apply() : updates.check()"
      >
        {{ updates.ready ? 'Update now' : 'Check for updates' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.app-update {
  display: grid;
  gap: var(--atlas-spacing-sm);
  color: var(--atlas-muted);
  font-size: 0.875rem;
  line-height: 1.4;
}

.message {
  display: flex;
  align-items: center;
  gap: var(--atlas-spacing-sm);
}

.details {
  flex: 1;
  min-width: 0;
}

.progress {
  display: grid;
  gap: var(--atlas-spacing-xs);
  font-variant-numeric: tabular-nums;
}

progress {
  appearance: none;
  width: 100%;
  min-width: 0;
  height: 0.3rem;
  overflow: hidden;
  border: none;
  border-radius: var(--atlas-radius-control);
  background: var(--atlas-line);
}

progress::-webkit-progress-bar {
  background: transparent;
}

progress::-webkit-progress-value {
  background: #8ed8eb;
}

progress::-moz-progress-bar {
  background: #8ed8eb;
}

svg {
  flex: none;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0.55rem;
  border-radius: 50%;
  background: color-mix(in oklab, currentColor 12%, transparent);
}

.ready {
  --update-accent: #8ed8eb;
}

.ready svg {
  color: var(--update-accent);
}

.status {
  color: var(--atlas-text);
  font-size: 1rem;
  font-weight: 550;
  margin-bottom: var(--atlas-spacing-2xs);
}

.actions {
  display: flex;
  gap: var(--atlas-spacing-sm);
}

button {
  flex: 1;
  min-height: var(--atlas-touch-target);
  padding: var(--atlas-spacing-xs) var(--atlas-spacing-sm);
  border: 1px solid var(--atlas-line);
  border-radius: var(--atlas-radius-control);
  color: var(--atlas-text);
  background: var(--atlas-control-hover);
  font-size: 0.94rem;
  font-weight: 500;
  cursor: pointer;
}

.ready button:last-child {
  background: var(--update-accent);
  border-color: transparent;
  color: var(--atlas-surface);
}

button:focus-visible {
  outline: 2px solid var(--atlas-text);
  outline-offset: 3px;
}

button:hover {
  filter: brightness(1.1);
}

button:active {
  filter: brightness(0.9);
}

button:disabled {
  opacity: 0.65;
  cursor: wait;
}

@media (min-width: 641px) {
  .app-update {
    grid-template-columns: 1fr auto;
    align-items: center;
  }

  button {
    flex: auto;
  }
}
</style>
