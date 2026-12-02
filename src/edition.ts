// The public kit always builds the shareable edition (no synced library, no highlights).
export type Edition = 'personal' | 'friends';
export const EDITION: Edition = 'friends';
export const IS_FRIENDS = true;
