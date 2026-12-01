'use client'
import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { loadEvents, loadProducts } from '@/lib/store'
import { splitNama } from '@/lib/format'

// Pusat pemantauan: siapa yang login dan siapa yang membuka (klik) tiap web/produk.
// Data hanya bisa dibaca pemilik (RLS gw_is_owner); aktivitas pemilik sendiri tidak dicatat.

const RENTANG = [['hari', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['semua', 'Semua']]
const AKSI = { login: 'Login', klik_produk: 'Buka web (View Product)', klik_order: 'Klik Order' }
const TZ = 'Asia/Jakarta'

function sejak(r) {
  if (r === 'semua') return null
  if (r === 'hari') {
    const tgl = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
    return new Date(`${tgl}T00:00:00+07:00`).toISOString()
  }
  return new Date(Date.now() - Number(r) * 86400000).toISOString()
}
const waktu = (iso) => new Date(iso).toLocaleString('id-ID', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const tamu = (pid) => `Tamu #${String(pid || '------').slice(0, 6)}`

function Tile({ label, nilai, sub }) {
  return (
    <div className="border border-garis p-5">
      <div className="text-[13px] font-semibold text-ink/65">{label}</div>
      <div className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight">{nilai.toLocaleString('id-ID')}</div>
      <div className="mt-1 text-[13px] text-ink/55">{sub}</div>
    </div>
  )
}

export default function MonitorTab() {
  const [rentang, setRentang] = useState('7')
  const [events, setEvents] = useState(null)
  const [produk, setProduk] = useState([])
  const [err, setErr] = useState('')
  const [fJenis, setFJenis] = useState('')
  const [fProduk, setFProduk] = useState('')
  const [batas, setBatas] = useState(50)

  async function muat() {
    setErr(''); setEvents(null)
    try { setEvents(await loadEvents(sejak(rentang))) } catch (x) { setErr(x.message); setEvents([]) }
  }
  useEffect(() => { muat() }, [rentang]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadProducts({ all: true }).then(setProduk).catch(() => {}) }, [])

  const r = useMemo(() => {
    const ev = events || []
    // Browser yang pernah login: tamu dari browser yang sama bisa dikenali sebagai akun itu.
    const akunDiBrowser = {}
    for (const e of ev) if (e.user_email && e.pengunjung && !akunDiBrowser[e.pengunjung]) akunDiBrowser[e.pengunjung] = e.user_nama || e.user_email
    const siapa = (e) => (e.user_email ? { utama: e.user_nama || e.user_email, sub: e.user_nama ? e.user_email : '' } : { utama: tamu(e.pengunjung), sub: akunDiBrowser[e.pengunjung] ? `browser yang sama dengan ${akunDiBrowser[e.pengunjung]}` : 'belum login' })
    const orang = (list) => new Set(list.map((e) => e.user_id || 'p:' + e.pengunjung)).size

    const login = ev.filter((e) => e.jenis === 'login')
    const klik = ev.filter((e) => e.jenis === 'klik_produk')
    const order = ev.filter((e) => e.jenis === 'klik_order')

    const perWeb = new Map(produk.map((p) => [p.id, { id: p.id, nama: p.nama, link: p.link, klik: [], order: [] }]))
    for (const e of [...klik, ...order]) {
      const key = e.product_id || 'hapus:' + e.product_nama
      if (!perWeb.has(key)) perWeb.set(key, { id: key, nama: e.product_nama || 'Produk terhapus', link: e.tujuan, klik: [], order: [] })
      perWeb.get(key)[e.jenis === 'klik_produk' ? 'klik' : 'order'].push(e)
    }
    const web = [...perWeb.values()].map((w) => ({
      ...w, nKlik: w.klik.length, nOrang: orang(w.klik), nAkun: new Set(w.klik.filter((e) => e.user_id).map((e) => e.user_id)).size,
      nOrder: w.order.length, terakhir: [...w.klik, ...w.order].map((e) => e.created_at).sort().pop(),
    })).sort((a, b) => b.nKlik - a.nKlik || b.nOrder - a.nOrder || a.nama.localeCompare(b.nama))

    const akun = new Map()
    for (const e of login) {
      const a = akun.get(e.user_id) || { nama: e.user_nama, email: e.user_email, n: 0, terakhir: e.created_at, perangkat: e.perangkat }
      a.n++; akun.set(e.user_id, a)
    }
    return { login, klik, order, web, akun: [...akun.values()], siapa, orang }
  }, [events, produk])

  const daftar = (events || []).filter((e) => (!fJenis || e.jenis === fJenis) && (!fProduk || e.product_id === fProduk))
  const maks = Math.max(1, ...r.web.map((w) => w.nKlik))

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h2 className="text-xl font-extrabold tracking-tight">Pusat pemantauan</h2>
          <p className="mt-0.5 text-sm text-ink/60">Siapa yang login dan web mana yang dibuka dari toko. Aktivitas Anda sendiri tidak ikut dihitung.</p>
        </div>
        <div className="flex border border-garis" role="group" aria-label="Rentang waktu">
          {RENTANG.map(([id, t]) => (
            <button key={id} onClick={() => setRentang(id)} aria-pressed={rentang === id}
              className={`px-3.5 py-2 text-sm font-semibold ${rentang === id ? 'bg-ink text-white' : 'text-ink/70 hover:bg-abu'}`}>{t}</button>
          ))}
        </div>
        <button onClick={muat} className="btn-outline px-3 py-2"><RefreshCw size={15} /> Muat ulang</button>
      </div>

      {err && <div className="border border-api/40 bg-api-soft px-4 py-3 text-sm">Gagal memuat: {err}</div>}
      {!events ? <div className="text-sm text-ink/50">Memuat data…</div> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Tile label="Login" nilai={r.login.length} sub={`${r.akun.length} akun berbeda`} />
            <Tile label="Buka web (View Product)" nilai={r.klik.length} sub={`${r.orang(r.klik)} orang berbeda`} />
            <Tile label="Klik Order" nilai={r.order.length} sub={`${r.orang(r.order)} orang berbeda`} />
          </div>

          <section>
            <h3 className="text-lg font-extrabold tracking-tight">Klik per web</h3>
            <p className="mt-0.5 text-sm text-ink/60">Berapa kali tombol View Product tiap web ditekan, dan oleh berapa orang.</p>
            <div className="mt-4 divide-y divide-garis border-y border-garis">
              {r.web.map((w) => (
                <div key={w.id} className="grid items-center gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[200px_1fr_auto]"
                  title={`${w.nama}: ${w.nKlik} klik dari ${w.nOrang} orang (${w.nAkun} punya akun), ${w.nOrder} klik Order${w.terakhir ? ', terakhir ' + waktu(w.terakhir) : ''}`}>
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-bold">{splitNama(w.nama).utama}</div>
                    {w.link && <div className="truncate text-xs text-ink/50">{w.link.replace(/^https?:\/\//, '').replace(/\/$/, '')}</div>}
                  </div>
                  <div className="h-3" aria-hidden="true">
                    {w.nKlik > 0 && <div className="h-full rounded-r bg-api" style={{ width: `${(w.nKlik / maks) * 100}%`, minWidth: 4 }} />}
                  </div>
                  <div className="text-sm tabular-nums sm:text-right">
                    <b className="text-base">{w.nKlik}</b> klik · {w.nOrang} orang
                    <span className="block text-xs text-ink/55">{w.nAkun} punya akun · {w.nOrder} klik Order</span>
                  </div>
                </div>
              ))}
              {r.web.length === 0 && <div className="py-6 text-sm text-ink/55">Belum ada produk.</div>}
            </div>
          </section>

          <section>
            <h3 className="text-lg font-extrabold tracking-tight">Siapa yang login</h3>
            {r.akun.length === 0 ? <p className="mt-2 text-sm text-ink/55">Belum ada yang login pada rentang ini.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-ink text-[13px] text-ink/65"><tr><th className="py-2 pr-4 font-semibold">Akun</th><th className="py-2 pr-4 text-right font-semibold">Jumlah login</th><th className="py-2 pr-4 font-semibold">Terakhir</th><th className="py-2 font-semibold">Perangkat terakhir</th></tr></thead>
                  <tbody className="divide-y divide-garis">
                    {r.akun.map((a) => (
                      <tr key={a.email}>
                        <td className="py-2.5 pr-4"><div className="font-semibold">{a.nama || a.email}</div>{a.nama && <div className="text-xs text-ink/55">{a.email}</div>}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{a.n}</td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">{waktu(a.terakhir)}</td>
                        <td className="py-2.5 text-ink/70">{a.perangkat || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="flex flex-wrap items-end gap-3">
              <div className="mr-auto">
                <h3 className="text-lg font-extrabold tracking-tight">Aktivitas terbaru</h3>
                <p className="mt-0.5 text-sm text-ink/60">Tamu dikenali per browser. Bila browser yang sama pernah dipakai login, akunnya ikut ditampilkan.</p>
              </div>
              <select value={fJenis} onChange={(e) => { setFJenis(e.target.value); setBatas(50) }} className="input w-auto py-2" aria-label="Saring aksi">
                <option value="">Semua aksi</option>
                {Object.entries(AKSI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select value={fProduk} onChange={(e) => { setFProduk(e.target.value); setBatas(50) }} className="input w-auto py-2" aria-label="Saring web">
                <option value="">Semua web</option>
                {produk.map((p) => <option key={p.id} value={p.id}>{splitNama(p.nama).utama}</option>)}
              </select>
            </div>
            {daftar.length === 0 ? <p className="mt-4 text-sm text-ink/55">Belum ada aktivitas yang cocok.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-ink text-[13px] text-ink/65"><tr><th className="py-2 pr-4 font-semibold">Waktu (WIB)</th><th className="py-2 pr-4 font-semibold">Siapa</th><th className="py-2 pr-4 font-semibold">Aksi</th><th className="py-2 pr-4 font-semibold">Web</th><th className="py-2 font-semibold">Perangkat</th></tr></thead>
                  <tbody className="divide-y divide-garis">
                    {daftar.slice(0, batas).map((e) => {
                      const s = r.siapa(e)
                      return (
                        <tr key={e.id}>
                          <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums">{waktu(e.created_at)}</td>
                          <td className="py-2.5 pr-4"><div className="font-semibold">{s.utama}</div>{s.sub && <div className="text-xs text-ink/55">{s.sub}</div>}</td>
                          <td className="py-2.5 pr-4">{AKSI[e.jenis] || e.jenis}</td>
                          <td className="py-2.5 pr-4">{e.product_nama ? splitNama(e.product_nama).utama : '-'}</td>
                          <td className="py-2.5 text-ink/70">{e.perangkat || '-'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {daftar.length > batas && <button onClick={() => setBatas(batas + 100)} className="btn-outline mt-4">Tampilkan lebih banyak ({daftar.length - batas} lagi)</button>}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
