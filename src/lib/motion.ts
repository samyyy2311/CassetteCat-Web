import { prefersReducedMotion } from 'svelte/motion'

// Svelte's transitions don't run through CSS, so the reduced motion rule in app.css can't switch them off.
export const ms = (duration: number) => (prefersReducedMotion.current ? 0 : duration)
