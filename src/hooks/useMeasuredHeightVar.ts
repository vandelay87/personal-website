import { useCallback, useRef, type RefCallback } from 'react'

// Writes an element's live-measured border-box height to a CSS custom
// property on the document root via ResizeObserver, so consumers (e.g.
// `scroll-margin-block-start` on a landmark that sits below a sticky
// element) can track the element's real rendered size instead of a
// hand-tuned token approximation.
//
// Returns a callback ref rather than reading a RefObject in an effect, so the
// observer follows the element itself: it attaches whenever a node mounts
// (even one that first appears after the component mounted), and React 19's
// ref-callback cleanup disconnects it when that node is replaced or unmounts.
export const useMeasuredHeightVar = (propertyName: string): RefCallback<HTMLElement> => {
  const lastHeightRef = useRef<number | null>(null)

  return useCallback(
    (element: HTMLElement | null) => {
      if (!element) return

      // Each attach starts with an empty cache, so the first measurement is
      // always written, even under a new property name.
      lastHeightRef.current = null

      // entry.borderBoxSize, not getBoundingClientRect() — borderBoxSize is by
      // definition the content+padding+border box, so it already includes the
      // element's border-block-end without forcing a synchronous layout read on
      // every firing (getBoundingClientRect() falls back for the handful of
      // older engines that don't support borderBoxSize). Also re-fires on wrap
      // (e.g. single row -> two rows on narrow viewports), so the custom
      // property stays accurate for consumers like
      // scroll-margin-block-start without them needing wrap-aware media
      // queries. The rounded height is cached so sub-pixel jitter mid-resize
      // doesn't trigger redundant writes — every setProperty ripples a
      // style/layout recalc out to those consumers, not just the observed
      // element.
      const observer = new ResizeObserver((entries) => {
        const [entry] = entries
        const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.getBoundingClientRect().height
        const roundedHeight = Math.round(height)

        if (roundedHeight === lastHeightRef.current) return

        lastHeightRef.current = roundedHeight
        document.documentElement.style.setProperty(propertyName, `${roundedHeight}px`)
      })
      observer.observe(element)

      return () => observer.disconnect()
    },
    [propertyName]
  )
}
