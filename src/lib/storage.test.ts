import { expect, test, vi } from 'vitest'
import { load, store, unsaved } from './storage'

test('holds what the browser refuses until it takes it', () => {
  const kept = new Map<string, string>()
  let full = true
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error('full')
      kept.set(key, value)
    },
  })
  expect(store('record', [1])).toBe(false)
  expect(load('record', [])).toEqual([1])
  full = false
  expect(store('record', [...load<number[]>('record', []), 2])).toBe(true)
  expect(unsaved('record')).toBe(false)
  expect(kept.get('record')).toBe('[1,2]')
  vi.unstubAllGlobals()
})
