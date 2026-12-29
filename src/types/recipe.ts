import type { z } from "zod/mini";

import { IMAGE_BASE, type ImageVariant } from "./image";
import type {
  adminRecipeSummarySchema,
  ingredientSchema,
  recipeImageSchema,
  recipeIndexSchema,
  recipeSchema,
  stepSchema,
  tagSchema,
} from "./recipeSchemas";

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
