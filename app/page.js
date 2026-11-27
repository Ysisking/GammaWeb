'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Shell from '@/components/Shell'
import Showcase from '@/components/Showcase'
import { useSite } from './providers'
import { loadCategories, loadProducts, loadReviews } from '@/lib/store'
import { asset } from '@/lib/config'
import { SEED } from '@/data/seed'
import { waLink } from '@/lib/format'
import { ArrowRight, Factory, LayoutGrid, Package, Sparkles, Wallet } from 'lucide-react'

const IKON = { '': LayoutGrid, manufaktur: Factory, finance: Wallet, layanan: Sparkles }

// Tab kategori di dasar hero; tab aktif mengikuti ?kategori= di alamat.
function KategoriTabs({ categories }) {
  const kat = useSearchParams().get('kategori') || ''
  return (
    <div role="tablist" aria-label="Kategori katalog" className="-mx-5 flex overflow-x-auto [scrollbar-width:none] sm:mx-0">
      {[{ id: 'semua', slug: '', nama: 'Semua kategori' }, ...categories].map((k) => {
        const Ikon = IKON[k.slug] || Package
        const aktif = kat === k.slug
        return (
          <Link key={k.id} href={k.slug ? `/?kategori=${k.slug}#katalog` : '/#katalog'} role="tab" aria-selected={aktif}
            className={`flex flex-none items-center gap-3 px-5 py-4 text-[15px] font-semibold transition-colors sm:px-7 ${aktif ? 'bg-white text-ink' : 'bg-[#EFEFEF] text-ink/70 hover:bg-[#E2E2E2] hover:text-ink'}`}>
            <Ikon size={22} strokeWidth={1.5} aria-hidden="true" />{k.nama}
          </Link>
        )
      })}
    </div>
  )
}

export default function Home() {
  const { settings: s } = useSite()
  const [categories, setCategories] = useState(SEED.categories)
  const [products, setProducts] = useState(null)
  const [reviews, setReviews] = useState([])
  useEffect(() => {
    loadCategories().then(setCategories).catch(() => {})
    loadProducts().then(setProducts).catch(() => setProducts([]))
    loadReviews().then(setReviews).catch(() => {})
  }, [])
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : null
  const menu = [
    { href: '/tentang/', t: 'About gammaproject', d: 'Siapa di balik toko ini dan apa saja yang dikerjakan.', aksi: 'Baca selengkapnya' },
    { href: '/ulasan/', t: 'Review', d: avg ? `${avg} dari 5, berdasarkan ${reviews.length} ulasan pelanggan.` : 'Baca pengalaman pelanggan, atau tulis ulasan Anda sendiri.', aksi: 'Lihat review' },
    { href: '/#katalog', t: 'Order produk/jasa', d: 'Pilih dari katalog, tekan Order, lalu konfirmasi. Akun hanya diminta saat memesan.', aksi: 'Mulai order' },
  ]
  return (
    <Shell bleed>
      {/* Pita pengumuman */}
      <a href={waLink(s.wa_number, 'Halo gammaproject, saya mau konsultasi dulu.')} target="_blank" rel="noopener noreferrer" className="group block bg-[#3A3A3A] text-white">
        <div className="wadah flex items-center gap-3 py-3 text-[15px] leading-snug">
          <ArrowRight size={18} className="flex-none rounded-full border border-white/80 p-[2px]" aria-hidden="true" />
          <span><span className="uppercase">Konsultasi gratis</span> <span className="text-white/50">|</span> Tanya dulu sebelum order, langsung dengan pemiliknya. <span className="font-bold uppercase underline underline-offset-4 group-hover:no-underline">Chat WhatsApp</span></span>
        </div>
      </a>

      {/* Hero: foto sampul selebar layar, digelapkan di kiri agar judul terbaca. */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <img src={asset(s.sampul_url)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_40%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.9) 0%, rgba(0,0,0,.78) 34%, rgba(0,0,0,.35) 60%, rgba(0,0,0,.1) 100%)' }} />
        <div className="wadah flex min-h-[260px] flex-col justify-center py-12 sm:min-h-[300px] lg:min-h-[340px]">
          <h1 className="max-w-3xl text-[34px] font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">{s.nama_usaha}</h1>
          {s.tagline && <p className="mt-4 max-w-2xl text-base font-semibold text-white/85 sm:text-lg">{s.tagline}</p>}
        </div>
      </section>

      {/* Tab kategori: pita sendiri di bawah foto, tidak menutupi hero */}
      <div className="border-b border-garis bg-[#EFEFEF]">
        <div className="wadah">
          <Suspense fallback={null}><KategoriTabs categories={categories} /></Suspense>
        </div>
      </div>

      {/* Katalog dengan sub-menu */}
      <section id="katalog" className="scroll-mt-32 py-12 sm:py-16">
        <div className="wadah">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Produk &amp; layanan</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-ink/70">Buka tampilan asli tiap produk dari tombol di kartunya, atau tekan <b>Order</b> untuk memesan.</p>
          <div className="mt-8">
            {products
              ? <Suspense fallback={null}><Showcase categories={categories} products={products} /></Suspense>
              : <div className="text-sm text-ink/50">Memuat katalog…</div>}
          </div>
        </div>
      </section>

      {/* Kartu menu */}
      <section className="border-t border-garis py-12 sm:py-16">
        <div className="wadah grid gap-6 md:grid-cols-3">
          {menu.map(({ href, t, d, aksi }) => (
            <Link key={t} href={href} className="group flex flex-col border border-garis p-6 transition-colors hover:border-ink sm:p-7">
              <h3 className="text-xl font-extrabold tracking-tight">{t}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">{d}</p>
              <span className="mt-5 text-sm font-bold">{aksi} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span></span>
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  )
}
