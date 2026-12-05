import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://myday-app-production.up.railway.app'),
  title: 'MyDay — ตารางเรียน คลิป และงานรายวัน',
  description: 'เว็บแอปส่วนตัวสำหรับจัดการตารางเรียน การบ้าน สอบ และติดตามคลิปประจำสัปดาห์',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'MyDay — ตารางเรียน คลิป และงานรายวัน',
    description: 'เว็บแอปส่วนตัวสำหรับจัดการตารางเรียน การบ้าน สอบ และติดตามคลิปประจำสัปดาห์ ซิงค์ข้ามอุปกรณ์ 24 ชม.',
    url: 'https://myday-app-production.up.railway.app',
    siteName: 'MyDay',
    images: [
      {
        url: '/og-cover.png?v=2',
        width: 1200,
        height: 630,
        alt: 'MyDay — Personal Workspace',
      },
    ],
    locale: 'th_TH',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MyDay — ตารางเรียน คลิป และงานรายวัน',
    description: 'เว็บแอปส่วนตัวสำหรับจัดการตารางเรียน การบ้าน สอบ และติดตามคลิปประจำสัปดาห์',
    images: ['/og-cover.png?v=2'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MyDay',
  },
};

export const viewport: Viewport = {
  themeColor: '#0D0E11',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="dark antialiased">
      <body className="bg-[#F5F5F4] text-[#141518] dark:bg-[#0D0E11] dark:text-[#F2F3F5] transition-colors duration-200 min-h-screen">
        {children}
      </body>
    </html>
  );
}
