import { Analytics } from '@vercel/analytics/next'
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const cormorant = Cormorant_Garamond({ subsets: ['latin'], variable: '--font-cormorant', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })

export const metadata: Metadata = {
  title: 'Bread & Breath — Curated Prayers & Daily Peace',
  description: 'Curated Prayers & Daily Peace',
  generator: 'v0.app',
  applicationName: 'Bread & Breath',
  icons: {
    icon: '/bread-and-breath-mark.svg',
    apple: '/bread-and-breath-mark.svg',
  },
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#faf7f2' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} bg-background`}>
      <body className="antialiased font-sans">{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body>
    </html>
  )
}
