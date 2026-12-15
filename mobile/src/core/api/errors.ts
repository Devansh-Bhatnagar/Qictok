export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
  ) {
    super(message || code);
    this.name = 'ApiError';
  }
}

export function friendlyError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'biometrics_consent_required') {
      return 'Biometric reactions are turned off in Privacy & Consents.';
    }
    if (err.code === 'invalid_otp') return 'Incorrect or expired 6-digit code.';
    if (err.code === 'otp_cooldown') return 'Please wait a few seconds before resending.';
    if (err.code === 'user_blocked') return 'You cannot contact a blocked account.';
    if (err.status === 401) return 'Session expired. Please sign in again.';
    return err.message;
  }
  if (err instanceof Error) {
    if (err.message.includes('Network request failed')) {
      return 'Cannot reach QICTOK server. Check API URL or switch to Mock Mode.';
    }
    return err.message;
  }
  return 'Something went wrong.';
}
