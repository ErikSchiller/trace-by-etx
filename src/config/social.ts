export const SOCIAL = {
  tiktok: 'https://tiktok.com/@etx',
  instagram: 'https://instagram.com/etx',
  youtube: 'https://youtube.com/@etx',
  twitter: 'https://twitter.com/etx',
  discord: 'https://discord.gg/etx',
} as const;

/** Contact email. While it is empty every contact link stays hidden; fill it in and they come back. */
export const SUPPORT_EMAIL: string = '';

/** Owner details the law asks for in /aviso-legal. Public once filled in. */
export const OWNER = { name: '', address: '', taxId: '' };
