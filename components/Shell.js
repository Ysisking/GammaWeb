'use client'
import { useSite } from '@/app/providers'
import Footer from './Footer'
import OwnerCard from './OwnerCard'
import TopBar from './TopBar'

// Kerangka semua halaman: header, isi, footer (kontak WhatsApp/email ada di footer).
// Kartu profil pemilik hanya tampil saat pemilik sendiri yang sedang masuk.
// `bleed` = isi mengatur lebarnya sendiri (untuk hero selebar layar).
export default function Shell({ children, hideOwner = false, bleed = false }) {
  const { settings, isOwner } = useSite()
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="flex-1">{bleed ? children : <div className="wadah">{children}</div>}</main>
      {isOwner && !hideOwner && <OwnerCard settings={settings} />}
      <Footer settings={settings} />
    </div>
  )
}
