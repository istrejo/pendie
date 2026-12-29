/** Replaced at build time by scripts/deploy.mjs; absent in local builds and tests. */
declare const PENDIE_VERSION: string | undefined;

export const APP_VERSION = typeof PENDIE_VERSION === 'string' ? PENDIE_VERSION : 'dev';
