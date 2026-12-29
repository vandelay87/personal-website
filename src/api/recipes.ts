import type { AdminRecipeSummary, Recipe, RecipeIndex, Tag } from "@models/recipe";
import {
  adminRecipeSummaryListSchema,
  createdDraftSchema,
  recipeIndexListSchema,
  recipeListSchema,
  recipeSchema,
  tagListSchema,
  uploadUrlSchema,
} from "@models/recipeSchemas";

import { readJson } from "./readJson";

const API_BASE = import.meta.env.VITE_API_BASE ?? "https://api.akli.dev";

export const fetchRecipes = async (): Promise<RecipeIndex[]> => {
  const response = await fetch(`${API_BASE}/recipes`);
  return readJson(response, recipeIndexListSchema);
};

export const fetchRecipe = async (slug: string): Promise<Recipe> => {
  const response = await fetch(`${API_BASE}/recipes/${slug}`);
  return readJson(response, recipeSchema);
};

export const fetchTags = async (): Promise<Tag[]> => {
  const response = await fetch(`${API_BASE}/recipes/tags`);
  return readJson(response, tagListSchema);
};

export const fetchMyRecipes = async (token: string): Promise<Recipe[]> => {
  const response = await fetch(`${API_BASE}/me/recipes`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson(response, recipeListSchema);
};

export const createDraft = async (token: string): Promise<{ id: string; slug: string }> => {
  const response = await fetch(`${API_BASE}/recipes/drafts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return readJson(response, createdDraftSchema);
};

export const fetchAllRecipes = async (token: string): Promise<AdminRecipeSummary[]> => {
  const response = await fetch(`${API_BASE}/recipes/admin`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson(response, adminRecipeSummaryListSchema);
};

export const fetchRecipeByIdAdmin = async (
  token: string,
  id: string,
  signal?: AbortSignal,
): Promise<Recipe> => {
  const response = await fetch(`${API_BASE}/recipes/admin/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  return readJson(response, recipeSchema);
};

export const updateRecipe = async (
  token: string,
  id: string,
  data: Partial<Recipe>,
  signal?: AbortSignal,
): Promise<Recipe> => {
  const response = await fetch(`${API_BASE}/recipes/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
    signal,
  });
  return readJson(response, recipeSchema);
};

export const publishRecipe = async (token: string, id: string): Promise<Recipe> => {
  const response = await fetch(`${API_BASE}/recipes/${id}/publish`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson(response, recipeSchema);
};

export const unpublishRecipe = async (token: string, id: string): Promise<Recipe> => {
  const response = await fetch(`${API_BASE}/recipes/${id}/unpublish`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson(response, recipeSchema);
};

export const deleteRecipe = async (token: string, id: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/recipes/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
};

// Dev-only: route the S3 PUT through the vite proxy so the browser sees a
// same-origin request. The prod bucket's CORS only allows https://akli.dev.
const applyDevS3Proxy = (uploadUrl: string): string => {
  const bucketHost = import.meta.env.VITE_S3_BUCKET_HOST;
  if (!import.meta.env.DEV || !bucketHost) return uploadUrl;
  return uploadUrl.replace(`https://${bucketHost}`, "/s3-upload");
};

export const getUploadUrl = async (
  token: string,
  params: { recipeId: string; imageType: "cover" | "step"; stepId?: string },
): Promise<{ uploadUrl: string }> => {
  const response = await fetch(`${API_BASE}/recipes/images/upload-url`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const { uploadUrl } = await readJson(response, uploadUrlSchema);
  return { uploadUrl: applyDevS3Proxy(uploadUrl) };
};
