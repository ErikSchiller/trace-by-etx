/** Texts of the public pages other than the landing. Loaded with the first of them. */
import i18n from './i18n';
import { publicEs, publicEn } from './locales/public';

i18n.addResourceBundle('es', 'translation', publicEs, true, true);
i18n.addResourceBundle('en', 'translation', publicEn, true, true);
