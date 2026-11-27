'use client'
import { useSite } from '@/app/providers'
import Footer from './Footer'
import TopBar from './TopBar'

// Kerangka semua halaman: header, isi, footer (kontak WhatsApp/email ada di footer).
// `bleed` = isi mengatur lebarnya sendiri (untuk hero selebar layar).
export default function Shell({ children, hideOwner = false, bleed = false }) {
  const { settings } = useSite()
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="flex-1">{bleed ? children : <div className="wadah">{children}</div>}</main>
      <Footer settings={settings} />
    </div>
  )
}
