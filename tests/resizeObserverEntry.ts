export const makeResizeObserverEntry = (
  target: Element,
  blockSize = target.getBoundingClientRect().height,
): ResizeObserverEntry => {
  const size: ResizeObserverSize = { blockSize, inlineSize: 0 };
  return {
    target,
    borderBoxSize: [size],
    contentBoxSize: [size],
    devicePixelContentBoxSize: [size],
    contentRect: target.getBoundingClientRect(),
  };
};
