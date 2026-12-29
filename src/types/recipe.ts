import { z } from "zod/mini";

import { IMAGE_BASE, type ImageVariant } from "./image";

export type ImageType = "cover" | `step-${string}`;

export const recipeImageUrl = (slug: string, imageType: ImageType, variant: ImageVariant): string =>
  `${IMAGE_BASE}/recipes/${slug}/${imageType}-${variant}.webp`;

export const stepImageType = (stepId: string): ImageType => `step-${stepId}`;

export const parseImageType = (
  imageType: ImageType,
): { kind: "cover" } | { kind: "step"; stepId: string } =>
  imageType === "cover"
    ? { kind: "cover" }
    : { kind: "step", stepId: imageType.slice("step-".length) };

export interface ImageReadyUpdate {
  imageType: ImageType;
  processedAt: number;
}

export const sluggify = (input: string): string =>
  input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

// Schemas describe what the recipes API actually returns, which is looser than
// a published recipe: drafts can lack times, servings and a cover image (the
// API stores a removed cover as null).
const recipeImageSchema = z.object({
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

const ingredientSchema = z.object({
  item: z.string(),
  quantity: z.string(),
  unit: z.string(),
});

const stepSchema = z.object({
  stepId: z.string(),
  order: z.number(),
  text: z.string(),
  image: z.optional(recipeImageSchema),
});

export const tagSchema = z.object({
  tag: z.string(),
  count: z.number(),
});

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

export type RecipeImage = z.output<typeof recipeImageSchema>;
export type Ingredient = z.output<typeof ingredientSchema>;
export type Step = z.output<typeof stepSchema>;
export type Tag = z.output<typeof tagSchema>;
export type RecipeIndex = z.output<typeof recipeIndexSchema>;
export type AdminRecipeSummary = z.output<typeof adminRecipeSummarySchema>;
export type Recipe = z.output<typeof recipeSchema>;

export const applyStepReadiness = (steps: Step[], updates: ImageReadyUpdate[]): Step[] => {
  const byImageType = new Map(updates.map((u) => [u.imageType, u.processedAt]));
  let changed = false;
  const nextSteps = steps.map((step) => {
    if (!step.image) return step;
    const processedAt = byImageType.get(stepImageType(step.stepId));
    if (processedAt === undefined) return step;
    changed = true;
    return { ...step, image: { ...step.image, processedAt } };
  });
  return changed ? nextSteps : steps;
};
