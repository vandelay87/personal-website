import { act } from "@testing-library/react";

/**
 * Runs a synchronous callback inside async `act`, so React also flushes the
 * promises it settles (mocked fetches, state updates after `await`) before
 * the test goes on.
 */
export const actAsync = (callback: () => void): Promise<void> =>
  act(() => {
    callback();
    return Promise.resolve();
  });
