import type { z } from "zod/mini";

export const readJson = async <S extends z.ZodMiniType>(
  response: Response,
  schema: S,
): Promise<z.output<S>> => {
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return schema.parse(await response.json());
};
