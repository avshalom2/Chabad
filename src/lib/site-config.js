const defaultContactEmail = 'kfar770@gmail.com';
const defaultContactFromEmail = 'onboarding@resend.dev';
const defaultWhatsAppPhone = '0522523430';
const defaultContactAddress = 'משכית 22, הרצליה פיתוח';

function normalizeWhatsAppPhone(value) {
  const digits = String(value || defaultWhatsAppPhone).replace(/\D/g, '');
  if (!digits) return normalizeWhatsAppPhone(defaultWhatsAppPhone);
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `972${digits.slice(1)}`;
  return digits;
}

export const siteConfig = {
  contact: {
    email: process.env.CONTACT_FORM_TO_EMAIL || defaultContactEmail,
    fromEmail: process.env.CONTACT_FORM_FROM_EMAIL || defaultContactFromEmail,
    address: process.env.CONTACT_ADDRESS || defaultContactAddress,
    phone: process.env.CONTACT_WHATSAPP_PHONE || defaultWhatsAppPhone,
    whatsappPhone: normalizeWhatsAppPhone(process.env.CONTACT_WHATSAPP_PHONE),
  },
  youtube: {
    rabbiClassesPlaylistId: 'PLs6HF4Iew6CO5UTrYdILjSLTucgWphtwd',
    rabbiClassPlaylists: [
      {
        id: 'menachem-meidanchik',
        name: 'הרב מנחם מיידנצ׳יק',
        playlistId: 'PLs6HF4Iew6CO5UTrYdILjSLTucgWphtwd',
      },
    ],
  },
};
