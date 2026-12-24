import { siteConfig } from './site-config.js';
import { defaultStoreHours } from './store-hours-defaults.js';

export const origin = 'https://www.chabadmaskit.org.il';

export function homepageSchema(hours) {
  const { address, phone, email } = siteConfig.contact;
  const name = 'בית חב״ד אזור התעשייה הרצליה פיתוח';
  const postal = { '@type': 'PostalAddress', streetAddress: address.split(',')[0], addressLocality: 'הרצליה', addressCountry: 'IL' };
  const telephone = '+' + phone.replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '972');
  const store = { ...defaultStoreHours, ...hours };
  const range = /^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\s*[-–—]\s*([01]\d:[0-5]\d|2[0-3]:[0-5]\d)$/.exec(store.hours);
  const openingHours = range && store.days === defaultStoreHours.days
    ? [`Su-Th ${range[1]}-${range[2]}`] : undefined;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name, alternateName: 'בית חבד הרצליה פיתוח', url: origin + '/', inLanguage: 'he-IL', publisher: { '@id': origin + '/#chabad' } },
      { '@type': 'Organization', '@id': origin + '/#chabad', name, url: origin + '/',
        logo: origin + '/header-chabad-wordmark.png', address: postal, telephone, email,
        location: { '@type': 'Synagogue', name, address: postal,
          hasMap: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) },
        department: { '@type': 'Store', name: 'חנות ' + name, telephone, address: postal, openingHours },
      },
    ],
  };
}
