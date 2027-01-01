import { onBeforeUnmount, type Directive } from 'vue'

// extend the country list before reaching the button, without moving keyboard focus
export function useMoreCountries(append: (group: string) => undefined): Directive<HTMLButtonElement> {
  const margin = '600px'
  const options = { rootMargin: margin, scrollMargin: margin }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected || target === document.activeElement) continue
      const group = target.getAttribute('data-group')
      if (group) append(group)
    }
  }, options)
  onBeforeUnmount(() => observer.disconnect())

  return {
    mounted(button: HTMLButtonElement) {
      observer.observe(button)
    },
    unmounted(button: HTMLButtonElement) {
      observer.unobserve(button)
    },
  }
}
