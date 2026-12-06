import { act, render } from '@testing-library/react'
import { createElement, type FC } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useMeasuredHeightVar } from './useMeasuredHeightVar'

// The shared MockResizeObserver in tests/setup.ts fires its callback exactly
// once, synchronously, from `observe()` — it can't simulate a second resize.
// This local mock captures the callback so tests can fire it repeatedly with
// controlled entries.
class ControllableResizeObserver {
  static instances: ControllableResizeObserver[] = []
  callback: ResizeObserverCallback
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ControllableResizeObserver.instances.push(this)
  }

  fire(entry: Partial<ResizeObserverEntry>) {
    this.callback([entry as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
}

const originalResizeObserver = window.ResizeObserver

const makeEntry = (blockSize: number, element: Element): Partial<ResizeObserverEntry> => ({
  target: element,
  borderBoxSize: [{ blockSize, inlineSize: 0 } as ResizeObserverSize],
})

beforeEach(() => {
  ControllableResizeObserver.instances = []
  window.ResizeObserver = ControllableResizeObserver as unknown as typeof ResizeObserver
})

afterEach(() => {
  window.ResizeObserver = originalResizeObserver
  document.documentElement.style.removeProperty('--test-height')
  vi.restoreAllMocks()
})

// Renders the hook the way a caller does: the returned ref goes on a real
// element, so React's own ref attach / ref-cleanup semantics are exercised.
const Harness: FC<{ show?: boolean; nodeKey?: string }> = ({ show = true, nodeKey = 'a' }) => {
  const ref = useMeasuredHeightVar('--test-height')
  return show ? createElement('div', { key: nodeKey, ref, 'data-testid': nodeKey }) : null
}

describe('useMeasuredHeightVar', () => {
  it('sets the CSS custom property on document.documentElement when the observed element resizes', () => {
    const { getByTestId } = render(createElement(Harness))
    const element = getByTestId('a')

    const [observer] = ControllableResizeObserver.instances
    expect(observer.observe).toHaveBeenCalledWith(element)
    act(() => {
      observer.fire(makeEntry(48, element))
    })

    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('48px')
  })

  it('skips the write when a later firing rounds to the same height (caching)', () => {
    const { getByTestId } = render(createElement(Harness))
    const element = getByTestId('a')
    const [observer] = ControllableResizeObserver.instances
    const setPropertySpy = vi.spyOn(document.documentElement.style, 'setProperty')

    act(() => {
      observer.fire(makeEntry(48, element))
    })
    expect(setPropertySpy).toHaveBeenCalledTimes(1)

    act(() => {
      observer.fire(makeEntry(48.2, element)) // rounds to the same 48px — no redundant write
    })
    expect(setPropertySpy).toHaveBeenCalledTimes(1)

    act(() => {
      observer.fire(makeEntry(60, element))
    })
    expect(setPropertySpy).toHaveBeenCalledTimes(2)
    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('60px')
  })

  it('does nothing until the element exists, then attaches when it appears after mount', () => {
    const { rerender, getByTestId } = render(createElement(Harness, { show: false }))
    expect(ControllableResizeObserver.instances).toHaveLength(0)

    rerender(createElement(Harness, { show: true }))
    const element = getByTestId('a')

    const [observer] = ControllableResizeObserver.instances
    expect(observer.observe).toHaveBeenCalledWith(element)
    act(() => {
      observer.fire(makeEntry(72, element))
    })
    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('72px')
  })

  it('disconnects from the old node and observes the new one when the element is swapped', () => {
    const { rerender, getByTestId } = render(createElement(Harness, { nodeKey: 'a' }))
    const [oldObserver] = ControllableResizeObserver.instances

    rerender(createElement(Harness, { nodeKey: 'b' }))
    const newElement = getByTestId('b')

    expect(oldObserver.disconnect).toHaveBeenCalledTimes(1)
    expect(ControllableResizeObserver.instances).toHaveLength(2)
    const newObserver = ControllableResizeObserver.instances[1]
    expect(newObserver.observe).toHaveBeenCalledWith(newElement)
    expect(newObserver.disconnect).not.toHaveBeenCalled()

    act(() => {
      newObserver.fire(makeEntry(96, newElement))
    })
    expect(document.documentElement.style.getPropertyValue('--test-height')).toBe('96px')
  })

  it('disconnects the observer on unmount', () => {
    const { unmount } = render(createElement(Harness))
    const [observer] = ControllableResizeObserver.instances

    unmount()

    expect(observer.disconnect).toHaveBeenCalledTimes(1)
  })
})
