import { useCallback, type RefCallback } from 'react'

// Writes an element's live-measured border-box height to a CSS custom
// property on the document root via ResizeObserver, so consumers (e.g.
// `scroll-margin-block-start` on a landmark that sits below a sticky
// element) can track the element's real rendered size instead of a
// hand-tuned token approximation.
//
// Returns a callback ref: each node it's attached to gets its own observer,
// disconnected by React's ref cleanup when the node is replaced or unmounts.
export const useMeasuredHeightVar = (
  propertyName: string
): RefCallback<HTMLElement> =>
  useCallback(
    (element: HTMLElement | null) => {
      if (!element) return

      // Rounded height cache, so sub-pixel jitter mid-resize doesn't trigger
      // redundant writes — every setProperty ripples a style/layout recalc out
      // to the property's consumers.
      let lastHeight: number | null = null

      const observer = new ResizeObserver(([entry]) => {
        // borderBoxSize already includes padding and border without forcing a
        // synchronous layout read; getBoundingClientRect() covers older
        // engines without it. Also re-fires on wrap (one row -> two on narrow
        // viewports), so consumers need no wrap-aware media queries.
        const height =
          entry.borderBoxSize?.[0]?.blockSize ??
          entry.target.getBoundingClientRect().height
        const roundedHeight = Math.round(height)

        if (roundedHeight === lastHeight) return

        lastHeight = roundedHeight
        document.documentElement.style.setProperty(
          propertyName,
          `${roundedHeight}px`
        )
      })
      observer.observe(element)

      return () => observer.disconnect()
    },
    [propertyName]
  )
