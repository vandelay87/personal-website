import { act } from "@testing-library/react";

export const actAsync = (callback: () => void): Promise<void> =>
  act(() => {
    callback();
    return Promise.resolve();
  });
