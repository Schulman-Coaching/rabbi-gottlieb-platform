import './globals.css'
import type { Metadata, Viewport } from 'next'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export const metadata: Metadata = {
  title: 'Rabbi Dovid Gottlieb - Torah Teachings',
  description: 'A comprehensive digital platform for the Torah teachings of Rabbi Dovid Gottlieb, featuring shiurim on Gemara, Halacha, Machshava, and more.',
  keywords: ['Torah', 'Rabbi Dovid Gottlieb', 'Shiurim', 'Yeshivat Har Etzion', 'Halacha', 'Machshava'],
  openGraph: {
    title: 'Rabbi Dovid Gottlieb - Torah Teachings',
    description: 'Over 1,700 shiurim on Gemara, Halacha, Machshava, Parsha, and more from Yeshivat Har Etzion.',
    type: 'website',
    siteName: 'Rabbi Dovid Gottlieb Torah Platform',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rabbi Dovid Gottlieb - Torah Teachings',
    description: 'Over 1,700 shiurim on Gemara, Halacha, Machshava, Parsha, and more.',
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  )
}
