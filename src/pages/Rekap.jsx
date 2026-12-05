import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

/* ============================================================
   KONFIGURASI
   ============================================================ */

// Tampilan di layar (ringkas)
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

// Tampilan di PDF (sesuai formulir DLH, termasuk ejaan "Nopember")
const BULAN_LENGKAP = [
  'Januari', 'Pebruari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'Nopember', 'Desember',
]

// Pengaturan export PDF (ubah di sini kalau format berubah)
const JUMLAH_BULAN = 11    // formulir DLH berhenti di Nopember. Ganti 12 kalau butuh Desember
const PAKAI_TOTAL = false   // true = tambah kolom "Total" di PDF (formulir DLH tidak punya)

// Satu sumber struktur: dipakai tampilan layar DAN export PDF
const STRUKTUR = [
  { judul: 'a. Daur Ulang', dbKey: 'daur_ulang', items: ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'] },
  { judul: 'b. Kerajinan',  dbKey: 'kerajinan',  items: ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'] },
  { judul: 'c. Plastik',    dbKey: 'plastik',    items: ['PET', 'HDPE', 'LDPE', 'PP', 'PS', 'PVC', 'Fleksibel', 'Lainnya'] },
  { judul: 'd. Kertas',     dbKey: 'kertas',     items: ['Kardus', 'Karton', 'HVS', 'UBC', 'Lainnya'] },
  { judul: 'e. Lainnya',    dbKey: 'lainnya',    items: ['Pakan Ternak', 'Sisa Makanan', 'Ranting/Daun', 'Residu'] },
]

// Pembagian halaman PDF (indeks STRUKTUR), sama seperti formulir:
// hal 1 = I + II.a | hal 2 = b, c | hal 3 = d, e
const HALAMAN_LANJUTAN = [[1, 2], [3, 4]]

// Tata letak PDF dalam mm (A4 landscape 297 x 210).
// Diukur dari foto formulir DLH, jadi perkiraan (akurasi sekitar +-2 mm).
const PDF_LAYOUT = {
  marginKiri: 25,
  marginKanan: 25,
  judulY: 28,             // baris "LAPORAN PENGELOLAAN SAMPAH ..."
  tahunY: 35,             // baris "TAHUN 2026"
  identitasY: 50.5,       // baris pertama identitas
  identitasJarak: 8,      // jarak antar baris identitas
  kiri:  { label: 29,  titikDua: 62,  nilai: 68 },
  kanan: { label: 148, titikDua: 198, nilai: 205 },
  bagianMulaiY: 77,       // posisi "I. Sampah Masuk" (hal 1)
  halamanLanjutY: 22,     // posisi judul pertama di hal 2 dan 3
  indentJudul: 8,         // geser teks judul dari tepi tabel
  kolomPertama: 26,       // lebar kolom "Bulan / Jumlah / kategori"
  tinggiBaris: 8,         // tinggi minimum tiap baris tabel
  jarakAntarTabel: 10,
  fontJudul: 11,
  fontIsi: 10,
  fontTabel: 9,
}

const formatAngka = (v) =>
  v > 0 ? v.toLocaleString('id-ID', { maximumFractionDigits: 2 }) : ''

const bacaInfo = () => {
  try {
    return JSON.parse(localStorage.getItem('infoPengelola') || '{}')
  } catch {
    return {}
  }
}

/* ============================================================
   KOMPONEN
   ============================================================ */

export default function Rekap() {
  const [tahun, setTahun] = useState('2026')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [info] = useState(bacaInfo)

  useEffect(() => {
    fetchData()
  }, [tahun])

  // Ambil semua baris (Supabase membatasi 1000 baris per query, jadi di-loop per halaman)
  async function fetchData() {
    setLoading(true)
    const UKURAN = 1000
    let semua = []
    let dari = 0

    while (true) {
      const { data: rows, error } = await supabase
        .from('sampah')
        .select('*')
        .gte('tanggal', `${tahun}-01-01`)
        .lte('tanggal', `${tahun}-12-31`)
        .order('tanggal', { ascending: true })
        .range(dari, dari + UKURAN - 1)

      if (error) {
        console.error('Gagal memuat data:', error)
        break
      }
      semua = semua.concat(rows)
      if (rows.length < UKURAN) break
      dari += UKURAN
    }

    setData(semua)
    setLoading(false)
  }

  // Total berat per bulan (array 12 angka)
  const hitungTotal = (kategori, subKategori = null) => {
    const result = Array(12).fill(0)
    data.forEach((item) => {
      if (item.kategori === kategori && (item.sub_kategori ?? null) === subKategori) {
        const bulanIndex = parseInt(item.tanggal.slice(5, 7), 10) - 1
        result[bulanIndex] += parseFloat(item.berat_kg) || 0
      }
    })
    return result
  }

  /* ----------------------------------------------------------
     EXPORT PDF (mengikuti formulir DLH, ukuran dari PDF_LAYOUT)
     ---------------------------------------------------------- */
  const exportToPDF = () => {
    const L = PDF_LAYOUT
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const W = doc.internal.pageSize.getWidth()
    const bulanPdf = BULAN_LENGKAP.slice(0, JUMLAH_BULAN)

    // Lebar kolom: kolom pertama tetap, kolom bulan dibagi rata
    const jumlahKolom = JUMLAH_BULAN + (PAKAI_TOTAL ? 1 : 0)
    const lebarTabel = W - L.marginKiri - L.marginKanan
    const lebarBulan = (lebarTabel - L.kolomPertama) / jumlahKolom
    const columnStyles = { 0: { halign: 'left', cellWidth: L.kolomPertama } }
    for (let c = 1; c <= jumlahKolom; c++) columnStyles[c] = { cellWidth: lebarBulan }

    // ---- Judul
    doc.setFont('helvetica', 'normal').setFontSize(L.fontJudul)
    doc.text('LAPORAN PENGELOLAAN SAMPAH TPS/ TPS 3R/ BANK SAMPAH', W / 2, L.judulY, { align: 'center' })
    doc.text(`TAHUN ${tahun}`, W / 2, L.tahunY, { align: 'center' })

    // ---- Identitas dua kolom (elemen ke-3 = true berarti tanpa titik dua, seperti "JENIS" di formulir)
    doc.setFontSize(L.fontIsi)
    const kiri = [
      ['NAMA', info.nama],
      ['ALAMAT', info.alamat],
      ['PENGELOLA', info.pengelola],
    ]
    const kanan = [
      ['PENANGGUNG JAWAB', info.penanggungJawab],
      ['NOMOR HP', info.hp],
      ['JENIS', info.jenis || 'TPS/ TPS 3R/ BANK SAMPAH', true],
    ]
    const tulisIdentitas = (daftar, kolom) => {
      daftar.forEach(([label, nilai, tanpaTitikDua], i) => {
        const y = L.identitasY + i * L.identitasJarak
        doc.text(label, kolom.label, y)
        if (!tanpaTitikDua) doc.text(':', kolom.titikDua, y)
        doc.text(String(nilai || ''), kolom.nilai, y)
      })
    }
    tulisIdentitas(kiri, L.kiri)
    tulisIdentitas(kanan, L.kanan)

    // ---- Helper
    const gambarJudul = (nomor, teks, y) => {
      doc.setFont('helvetica', 'normal').setFontSize(L.fontIsi)
      doc.text(nomor, L.marginKiri, y)
      doc.text(teks, L.marginKiri + L.indentJudul, y)
    }

    const gambarTabel = (startY, head, body, halignPertama = 'left', headerOpts = {}) => {
      const stylesKolom = {
        0: { halign: halignPertama, cellWidth: L.kolomPertama },
      }
      for (let c = 1; c <= jumlahKolom; c++) {
        stylesKolom[c] = { cellWidth: lebarBulan }
      }

      autoTable(doc, {
        startY,
        margin: { left: L.marginKiri, right: L.marginKanan },
        tableWidth: lebarTabel,
        head,
        body,
        theme: 'grid',
        pageBreak: 'avoid',
        styles: {
          fontSize: L.fontTabel,
          halign: 'center',
          valign: 'middle',
          textColor: 0,
          lineColor: 0,
          lineWidth: 0.2,
          cellPadding: 1.5,
          minCellHeight: L.tinggiBaris,
        },
        headStyles: {
          fillColor: 255,
          textColor: 0,
          fontStyle: 'normal',
          minCellHeight: headerOpts.minCellHeight ?? L.tinggiBaris,
          cellPadding: headerOpts.cellPadding ?? 1.5,
        },
        columnStyles: stylesKolom,
      })
      return doc.lastAutoTable.finalY
    }


    // // Menggambar satu tabel, mengembalikan posisi Y bawah tabel
    // const gambarTabel = (startY, head, body) => {
    //   autoTable(doc, {
    //     startY,
    //     margin: { left: L.marginKiri, right: L.marginKanan },
    //     tableWidth: lebarTabel,
    //     head,
    //     body,
    //     theme: 'grid',
    //     pageBreak: 'avoid',
    //     styles: {
    //       fontSize: L.fontTabel,
    //       halign: 'center',
    //       valign: 'middle',
    //       textColor: 0,
    //       lineColor: 0,
    //       lineWidth: 0.2,
    //       cellPadding: 1.5,
    //       minCellHeight: L.tinggiBaris,
    //     },
    //     headStyles: { fillColor: 255, textColor: 0, fontStyle: 'normal' },
    //     columnStyles,
    //   })
    //   return doc.lastAutoTable.finalY
    // }

    // Satu baris: nama + angka per bulan (+ total kalau dinyalakan)
    const susunBaris = (label, totals) => {
      const nilai = totals.slice(0, JUMLAH_BULAN)
      const baris = [label, ...nilai.map(formatAngka)]
      if (PAKAI_TOTAL) baris.push(formatAngka(nilai.reduce((a, b) => a + b, 0)))
      return baris
    }

    const susunHead = () => {
      const bulanRow = ['Bulan', ...bulanPdf]
      const unitRow = ['Jumlah', ...Array(JUMLAH_BULAN).fill('kg')]
      if (PAKAI_TOTAL) {
        bulanRow.push('Total')
        unitRow.push('kg')
      }
      return [bulanRow, unitRow]
    }

    // // Judul sub-bagian ("a. Daur Ulang") + tabelnya; mengembalikan Y bawah tabel
    // const renderBagian = ({ judul, dbKey, items }, yJudul) => {
    //   doc.setFont('helvetica', 'normal').setFontSize(L.fontIsi)
    //   doc.text(judul, L.marginKiri + L.indentJudul, yJudul)
    //   return gambarTabel(
    //     yJudul + 2.5,
    //     susunHead(),
    //     items.map((sub) => susunBaris(sub, hitungTotal(dbKey, sub)))
    //   )
    // }

    const renderBagian = ({ judul, dbKey, items }, yJudul, headerOpts = {}) => {
      doc.setFont('helvetica', 'normal').setFontSize(L.fontIsi)
      doc.text(judul, L.marginKiri + L.indentJudul, yJudul)
      return gambarTabel(
        yJudul + 2.5,
        susunHead(),
        items.map((sub) => susunBaris(sub, hitungTotal(dbKey, sub))),
        'left',
        headerOpts
      )
    }    

    // ---- Halaman 1: I. Sampah Masuk + II. Pemilahan (a. Daur Ulang)
    let y = L.bagianMulaiY
    gambarJudul('I.', 'Sampah Masuk', y)
    const headMasuk = [['Bulan', ...bulanPdf, ...(PAKAI_TOTAL ? ['Total'] : [])]]
    // y = gambarTabel(y + 2, headMasuk, [susunBaris('kg', hitungTotal('masuk'))])
    // y = gambarTabel(y + 2, headMasuk, [susunBaris('kg', hitungTotal('masuk'))], 'center')

    y = gambarTabel(y + 2, headMasuk, [susunBaris('kg', hitungTotal('masuk'))], 'center', { minCellHeight: 6, cellPadding: { top: 0.8, bottom: 0.8, left: 1, right: 1 } })

    const rapatHeader = {
      minCellHeight: 6,
      cellPadding: { top: 0.8, bottom: 0.8, left: 1, right: 1 },
    }
  
    y += 8
    gambarJudul('II.', 'Pemilahan Sampah', y)
    y += 5.5
    renderBagian(STRUKTUR[0], y, rapatHeader)

    // ---- Halaman 2 & 3
    HALAMAN_LANJUTAN.forEach((indeks) => {
      doc.addPage()
      let yy = L.halamanLanjutY
      indeks.forEach((i) => {
        yy = renderBagian(STRUKTUR[i], yy, rapatHeader) + L.jarakAntarTabel
      })
    })

    doc.save(`Laporan_Sampah_${(info.nama || 'TPS').replace(/\s+/g, '_')}_${tahun}.pdf`)
  }

  /* ----------------------------------------------------------
     TAMPILAN DI LAYAR
     ---------------------------------------------------------- */
  const renderBaris = (label, kategori, subKategori = null) => {
    const totals = hitungTotal(kategori, subKategori)
    const grandTotal = totals.reduce((a, b) => a + b, 0)
    return (
      <tr key={`${kategori}-${label}`} className="border-b border-emerald-100 hover:bg-emerald-50/50 transition-colors">
        <td className="p-2 border-r border-emerald-100 font-medium bg-emerald-50 text-left sticky left-0 z-10 min-w-[120px]">{label}</td>
        {totals.map((val, i) => (
          <td key={i} className="p-2 border-r border-emerald-100 text-center angka-rekap text-slate-700">{val > 0 ? val.toFixed(1) : '-'}</td>
        ))}
        <td className="p-2 text-center font-bold bg-yellow-50 angka-rekap text-emerald-900 sticky right-0 z-10 border-l border-emerald-100">{grandTotal.toFixed(1)}</td>
      </tr>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 print:shadow-none print:p-0 print:rounded-none">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3 print:hidden">
        <h2 className="text-xl font-bold text-emerald-800">📊 Rekap Tahunan</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={tahun}
            onChange={(e) => setTahun(e.target.value)}
            className="border border-emerald-200 rounded-lg px-3 py-1 bg-white text-sm flex-1 sm:flex-none"
          >
            <option value="2024">2024</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>

          {/* TOMBOL EXPORT PDF */}
          <button
            onClick={exportToPDF}
            disabled={loading || data.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-bold px-4 py-2 rounded-lg text-sm flex items-center gap-2"
          >
            📄 Export PDF
          </button>

          {/* TOMBOL EXPORT EXCEL (dinonaktifkan, fokus PDF)
          <button
            onClick={exportToExcel}
            disabled={data.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-bold px-4 py-2 rounded-lg text-sm flex items-center gap-2"
          >
            📥 Export Excel
          </button>
          */}
        </div>
      </div>

      {loading ? (
        <p className="text-center py-10 text-slate-500">⏳ Memuat data...</p>
      ) : data.length === 0 ? (
        <p className="text-center py-10 text-slate-500">Belum ada data untuk tahun {tahun}</p>
      ) : (
        <div className="overflow-x-auto rekap-scroll rounded-lg border border-emerald-100 print:border-none print:overflow-visible">
          <table className="w-full text-sm min-w-[800px] border-collapse">
            <thead>
              <tr className="bg-emerald-600 text-white">
                <th className="p-2 border-r border-emerald-500 text-left sticky left-0 z-10 bg-emerald-700 min-w-[120px]">Kategori</th>
                {BULAN.map((b) => (
                  <th key={b} className="p-2 border-r border-emerald-500">{b}</th>
                ))}
                <th className="p-2 bg-emerald-800 sticky right-0 z-10 border-l border-emerald-500">Total</th>
              </tr>
            </thead>
            <tbody>
              {renderBaris('I. Sampah Masuk', 'masuk')}
              <tr>
                <td colSpan="14" className="bg-emerald-100 font-bold p-2 text-emerald-900 sticky left-0 z-10">
                  II. Pemilahan Sampah
                </td>
              </tr>

              {STRUKTUR.flatMap(({ judul, dbKey, items }) => [
                <tr key={`${dbKey}-header`}>
                  <td colSpan="14" className="bg-gray-100 font-semibold p-2 text-sm text-gray-700">{judul}</td>
                </tr>,
                ...items.map((sub) => renderBaris(sub, dbKey, sub)),
              ])}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}