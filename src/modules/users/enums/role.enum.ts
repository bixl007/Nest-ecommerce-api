/**
 * Enum representing system-wide roles for users.
 * Using string-based enums ensures readable database rows (e.g. 'admin' instead of 0 or 1).
 */
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}
