import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'FitX — AI Fitness Koçun',
  description: 'X\'teki en iyi sporcu influencer\'larından beslenen kişisel AI fitness koçu.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
        {children}
      </body>
    </html>
  )
}
