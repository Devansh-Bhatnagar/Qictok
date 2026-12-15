"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeRetentionDates = computeRetentionDates;
exports.isEligibleForPurge = isEligibleForPurge;
function computeRetentionDates(autoDeleteSeconds, retentionDays, now = new Date()) {
    if (!autoDeleteSeconds || autoDeleteSeconds <= 0) {
        return { expiresAt: null, purgeAfter: null };
    }
    const expiresAt = new Date(now.getTime() + autoDeleteSeconds * 1000);
    const purgeAfter = new Date(expiresAt.getTime() + retentionDays * 86_400_000);
    return { expiresAt, purgeAfter };
}
function isEligibleForPurge(purgeAfter, legalHold, now = new Date()) {
    if (legalHold || !purgeAfter)
        return false;
    return purgeAfter.getTime() <= now.getTime();
}
//# sourceMappingURL=retention.js.map