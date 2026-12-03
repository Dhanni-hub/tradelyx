export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export function getPasswordResetFormError(password: string, confirmation: string) {
  if (password.length < MIN_PASSWORD_LENGTH) return "Use at least 8 characters for your new password.";
  if (password.length > MAX_PASSWORD_LENGTH) return "Your password must be 128 characters or fewer.";
  if (password !== confirmation) return "The passwords do not match.";
  return null;
}
