const parsedCode = Number(import.meta.env.VITE_APP_VERSION_CODE);

export const APP_VERSION_CODE: number = Number.isFinite(parsedCode) && parsedCode > 0 ? parsedCode : 1;
export const APP_VERSION_NAME: string = import.meta.env.VITE_APP_VERSION_NAME || '1.0.0';
export const DEFAULT_API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || '/api';
export const BUILD_UPDATE_FEED_URL: string = import.meta.env.VITE_UPDATE_FEED_URL || '';
export const BUILD_GITHUB_TOKEN: string = import.meta.env.VITE_GITHUB_TOKEN || '';
