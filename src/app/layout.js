import { origin } from '@/lib/seo';
import { Assistant, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import LayoutWrapper from "./LayoutWrapper";
import VisitorAnalytics from "./VisitorAnalytics";
import { siteConfig } from '@/lib/site-config';

const assistant = Assistant({ subsets: ['hebrew'], display: 'swap', variable: '--font-assistant' });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteTitle = 'בית חב״ד אזור התעשייה הרצליה פיתוח';
const siteDescription = 'בית חב״ד אזור התעשייה הרצליה פיתוח: זמני תפילה, שיעורי תורה, אירועים, שירותי יהדות ופעילות לקהילה.';

export const metadata = {
  metadataBase: new URL(origin),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    type: 'website',
    locale: 'he_IL',
    siteName: 'בית חב״ד אזור התעשייה הרצליה פיתוח',
    title: siteTitle,
    description: siteDescription,
    images: [{ url: '/header-chabad-wordmark.png', width: 1040, height: 510, alt: 'לוגו בית חב״ד – כל הלב לכל אחד' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: ['/header-chabad-wordmark.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl">
      <body
        className={`${assistant.variable} ${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}
      >
        <LayoutWrapper contactEmail={siteConfig.contact.email}>{children}</LayoutWrapper>
        <VisitorAnalytics />
      </body>
    </html>
  );
}
