'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronDown, Menu, Search, UserRound, X } from 'lucide-react'
import { useSite } from '@/app/providers'
import { loadCategories, signOut } from '@/lib/store'
import { asset } from '@/lib/config'
import { SEED } from '@/data/seed'

const NAV = [
  ['/tentang/', 'Tentang'],
  ['/ulasan/', 'Review'],
  ['/#katalog', 'Order'],
]

// Header dua lapis berlatar hitam:
// 1) logo, kotak pencarian produk, dan akun;  2) menu utama dengan sub-menu Katalog.
export default function TopBar() {
  const { user, isOwner } = useSite()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [katOpen, setKatOpen] = useState(false)
  const [cariOpen, setCariOpen] = useState(false)
  const [q, setQ] = useState('')
  const [kategori, setKategori] = useState(SEED.categories)
  const katRef = useRef(null)
  useEffect(() => { loadCategories().then(setKategori).catch(() => {}) }, [])
  useEffect(() => {
    if (!katOpen) return
    const tutup = (e) => { if (!katRef.current?.contains(e.target)) setKatOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setKatOpen(false) }
    document.addEventListener('mousedown', tutup); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', tutup); document.removeEventListener('keydown', esc) }
  }, [katOpen])

  async function logout() { await signOut(); setOpen(false); router.push('/') }
  function cari(e) {
    e.preventDefault()
    const kata = q.trim()
    setCariOpen(false); setOpen(false)
    router.push(kata ? `/?q=${encodeURIComponent(kata)}#katalog` : '/#katalog')
  }

  const item = 'text-[15px] font-semibold text-white/85 transition-colors hover:text-white'
  const kotakCari = (
    <form onSubmit={cari} role="search" className="relative w-full">
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60" aria-hidden="true" />
      <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Cari produk atau layanan" aria-label="Cari produk atau layanan"
        className="h-11 w-full rounded-md border border-transparent bg-white/[.13] pl-11 pr-3 text-[15px] text-white outline-none transition-colors placeholder:text-white/55 focus:border-white/50 focus:bg-white/[.18]" />
    </form>
  )

  return (
    <header className="sticky top-0 z-40 bg-black text-white">
      {/* Lapis 1 */}
      <div className="wadah flex h-16 items-center gap-6">
        <Link href="/" aria-label="Beranda" className="flex flex-none items-center gap-3">
          <img src={asset('/logo-terbalik.svg')} alt="gammaproject" className="h-6" />
          <span className="hidden border-l border-white/25 pl-3 text-[13px] font-semibold text-white/65 sm:block">official store</span>
        </Link>
        <div className="hidden max-w-md flex-1 md:block">{kotakCari}</div>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setCariOpen(!cariOpen)} className="p-2 md:hidden" aria-label="Cari" aria-expanded={cariOpen}><Search size={22} /></button>
          {user ? (
            <Link href="/akun/" className={`${item} flex items-center gap-2 px-2 py-2`}><UserRound size={22} strokeWidth={1.75} /><span className="hidden sm:inline">{user.nama.split(' ')[0]}</span></Link>
          ) : (
            <Link href="/masuk/" className={`${item} flex items-center gap-2 px-2 py-2`}><UserRound size={22} strokeWidth={1.75} /><span>Masuk</span></Link>
          )}
          <button onClick={() => setOpen(!open)} className="-mr-2 p-2 lg:hidden" aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}>{open ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
      </div>
      {cariOpen && <div className="wadah pb-3 md:hidden">{kotakCari}</div>}

      {/* Lapis 2: menu utama (desktop) */}
      <div className="hidden border-t border-white/15 lg:block">
        <nav className="wadah flex h-12 items-center gap-8" aria-label="Menu utama">
          <div ref={katRef} className="relative">
            <button onClick={() => setKatOpen(!katOpen)} aria-expanded={katOpen} aria-haspopup="true" className={`${item} flex items-center gap-1`}>
              Katalog <ChevronDown size={16} className={`transition-transform ${katOpen ? 'rotate-180' : ''}`} />
            </button>
            {katOpen && (
              <div className="absolute left-0 top-full mt-3 w-60 rounded-sm border border-garis bg-white py-2 text-ink shadow-xl">
                <Link href="/#katalog" onClick={() => setKatOpen(false)} className="block px-4 py-2.5 text-[15px] font-semibold hover:bg-abu">Semua produk &amp; layanan</Link>
                {kategori.map((k) => (
                  <Link key={k.id} href={`/?kategori=${k.slug}#katalog`} onClick={() => setKatOpen(false)} className="block px-4 py-2.5 text-[15px] hover:bg-abu">{k.nama}</Link>
                ))}
              </div>
            )}
          </div>
          {NAV.map(([href, label]) => <Link key={label} href={href} className={item}>{label}</Link>)}
          {user && (
            <div className="ml-auto flex items-center gap-7">
              {isOwner && <Link href="/admin/" className={item}>Kelola</Link>}
              <Link href="/pesanan/" className={item}>Pesanan</Link>
              <button onClick={logout} className={item}>Keluar</button>
            </div>
          )}
        </nav>
      </div>

      {/* Menu ponsel/tablet */}
      {open && (
        <nav className="border-t border-white/15 lg:hidden" aria-label="Menu utama">
          <div className="wadah flex flex-col py-2">
            <div className="border-b border-white/15 py-3 text-xs font-bold uppercase tracking-[.12em] text-white/50">Katalog</div>
            {kategori.map((k) => <Link key={k.id} href={`/?kategori=${k.slug}#katalog`} onClick={() => setOpen(false)} className="border-b border-white/15 py-3.5 pl-3 text-base font-semibold">{k.nama}</Link>)}
            {NAV.map(([href, label]) => <Link key={label} href={href} onClick={() => setOpen(false)} className="border-b border-white/15 py-3.5 text-base font-semibold">{label}</Link>)}
            {user && (
              <>
                {isOwner && <Link href="/admin/" onClick={() => setOpen(false)} className="border-b border-white/15 py-3.5 text-base font-semibold">Kelola</Link>}
                <Link href="/pesanan/" onClick={() => setOpen(false)} className="border-b border-white/15 py-3.5 text-base font-semibold">Pesanan saya</Link>
                <Link href="/akun/" onClick={() => setOpen(false)} className="border-b border-white/15 py-3.5 text-base font-semibold">Akun</Link>
                <button onClick={logout} className="py-3.5 text-left text-base font-semibold">Keluar</button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
