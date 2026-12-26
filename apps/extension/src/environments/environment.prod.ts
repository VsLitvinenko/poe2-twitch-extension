export const environment = {
  production: true,
  /**
   * EBS base URL. Must be absolute: Twitch Hosted Test serves the frontend from the
   * Twitch CDN, while this domain (nginx + cloudpub) proxies /api and /health to EBS.
   * Changing the domain requires rebuilding/re-tagging the web image and extension zip.
   */
  apiBase: 'https://poe2tvtiltvinenko.ru',
};
