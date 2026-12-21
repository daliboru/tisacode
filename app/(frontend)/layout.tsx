import { Analytics } from '@vercel/analytics/react'
import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { GuideSession } from './_components/guide/Session'
import './globals.css'

const sfPro = localFont({
  src: '../../public/fonts/SF_PRO.otf',
  variable: '--font-sf-pro',
})

const inter = localFont({
  src: '../../public/fonts/Inter.ttf',
  variable: '--font-inter',
  weight: '100 900',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.tisacode.com'),
  title: 'Tisacode · Product & technology consultancy',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${sfPro.variable}  antialiased`}>
        <GuideSession>{children}</GuideSession>
      </body>
      <Analytics />
    </html>
  )
}
