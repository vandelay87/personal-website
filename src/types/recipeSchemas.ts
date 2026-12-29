import { z } from "zod/mini";

export const recipeImageSchema = z.object({
  alt: z.string(),
  processedAt: z.optional(z.number()),
  // Editor-only signal: true when the editor knows there is no image to poll
  // for (e.g. a coverless recipe with no upload in flight). The recipe shape
  // alone cannot distinguish "no cover" from "cover uploaded, still processing"
  // (both lack processedAt), so the editor encodes absence explicitly. Never
  // persisted — it exists only to gate image-processing polling.
  absent: z.optional(z.boolean()),
});

const coverImageSchema = z.pipe(
  z.nullish(recipeImageSchema),
  z.transform((cover) => cover ?? undefined),
);

export const ingredientSchema = z.object({
  item: z.string(),
  quantity: z.string(),
  unit: z.string(),
});

export const stepSchema = z.object({
  stepId: z.string(),
  order: z.number(),
  text: z.string(),
  image: z.optional(recipeImageSchema),
});

export const tagSchema = z.object({
  tag: z.string(),
  count: z.number(),
});

export const createdDraftSchema = z.object({ id: z.string(), slug: z.string() });

export const uploadUrlSchema = z.object({ uploadUrl: z.string() });

export const recipeIndexSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  coverImage: coverImageSchema,
  tags: z.array(z.string()),
  prepTime: z.optional(z.number()),
  cookTime: z.optional(z.number()),
  servings: z.optional(z.number()),
  createdAt: z.string(),
});

const recipeStatusSchema = z.enum(["draft", "published"]);

export const adminRecipeSummarySchema = z.extend(recipeIndexSchema, {
  status: recipeStatusSchema,
  updatedAt: z.string(),
});

export const recipeSchema = z.extend(adminRecipeSummarySchema, {
  intro: z.string(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema),
  authorId: z.string(),
  authorName: z.string(),
  ttl: z.optional(z.number()),
});

export const recipeIndexListSchema = z.array(recipeIndexSchema);
export const recipeListSchema = z.array(recipeSchema);
export const adminRecipeSummaryListSchema = z.array(adminRecipeSummarySchema);
export const tagListSchema = z.array(tagSchema);
