import { z } from "zod/mini";

export const authTokensSchema = z.object({
  accessToken: z.string(),
  idToken: z.string(),
  refreshToken: z.string(),
});

export const refreshedTokensSchema = z.omit(authTokensSchema, { refreshToken: true });

const authChallengeSchema = z.object({
  challengeName: z.literal("NEW_PASSWORD_REQUIRED"),
  session: z.string(),
});

export const authResultSchema = z.union([authTokensSchema, authChallengeSchema]);

const adminRoleSchema = z.enum(["admin", "contributor"]);

export const adminUserSchema = z.object({
  email: z.string(),
  userId: z.string(),
  role: adminRoleSchema,
  status: z.enum(["confirmed", "pending"]),
});

export const adminUserListSchema = z.array(adminUserSchema);

export type AuthTokens = z.output<typeof authTokensSchema>;
export type RefreshedTokens = z.output<typeof refreshedTokensSchema>;
export type AuthChallenge = z.output<typeof authChallengeSchema>;
export type AuthResult = z.output<typeof authResultSchema>;
export type AdminRole = z.output<typeof adminRoleSchema>;
export type AdminUser = z.output<typeof adminUserSchema>;

export interface User {
  email: string;
  groups: string[];
}
