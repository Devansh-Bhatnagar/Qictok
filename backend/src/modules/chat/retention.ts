export interface RetentionDates {
  expiresAt: Date | null;
  purgeAfter: Date | null;
}

export function computeRetentionDates(
  autoDeleteSeconds: number | null | undefined,
  retentionDays: number,
  now = new Date(),
): RetentionDates {
  if (!autoDeleteSeconds || autoDeleteSeconds <= 0) {
    return { expiresAt: null, purgeAfter: null };
  }
  const expiresAt = new Date(now.getTime() + autoDeleteSeconds * 1000);
  const purgeAfter = new Date(expiresAt.getTime() + retentionDays * 86_400_000);
  return { expiresAt, purgeAfter };
}

export function isEligibleForPurge(
  purgeAfter: Date | null,
  legalHold: boolean,
  now = new Date(),
): boolean {
  if (legalHold || !purgeAfter) return false;
  return purgeAfter.getTime() <= now.getTime();
}
