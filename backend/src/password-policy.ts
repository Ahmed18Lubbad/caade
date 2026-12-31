export const MIN_PASSWORD_LENGTH = 12;

export function passwordCharacterCount(value: string): number {
  return Array.from(value).length;
}

export function isValidPassword(value: string): boolean {
  return passwordCharacterCount(value) >= MIN_PASSWORD_LENGTH;
}