import { z } from "zod";

export const RetryPolicySchema = z.object({
  cp1: z.number().int().nonnegative(),
  cp2: z.number().int().nonnegative(),
  cp3: z.number().int().nonnegative(),
  cp4: z.number().int().nonnegative(),
  finalAudit: z.number().int().nonnegative(),
});

export type RetryPolicy = z.infer<typeof RetryPolicySchema>;
export type RetryPolicyOverrides = Partial<RetryPolicy>;

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  cp1: 3,
  cp2: 2,
  cp3: 3,
  cp4: 3,
  finalAudit: 2,
};

export function getRetryPolicy(overrides: RetryPolicyOverrides = {}): RetryPolicy {
  return RetryPolicySchema.parse({ ...DEFAULT_RETRY_POLICY, ...overrides });
}