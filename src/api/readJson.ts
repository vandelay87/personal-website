import type { z } from "zod/mini";

export const readJson = async <S extends z.ZodMiniType>(
  response: Response,
  schema: S,
): Promise<z.output<S>> => schema.parse(await response.json());
