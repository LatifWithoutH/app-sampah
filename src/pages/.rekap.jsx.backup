import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import React from 'react' 

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

// Konfigurasi Struktur Laporan (Sesuai Format DLH)
const STRUKTUR_PEMILAHAN = {
  'a. Daur Ulang': ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'],
  'b. Kerajinan':  ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'],
  'c. Plastik':    ['PET', 'HDPE', 'LDPE', 'PP', 'PS', 'PVC', 'Fleksibel', 'Lainnya'],
  'd. Kertas':     ['Kardus', 'Karton', 'HVS', 'UBC', 'Lainnya'],
  'e. Lainnya':    ['Pakan Ternak', 'Sisa Makanan', 'Ranting/Daun', 'Residu']
}

export default function Rekap() {
  const [tahun, setTahun] = useState('2026')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [info] = useState(JSON.parse(localStorage.getItem('infoPengelola') || '{}'))

  useEffect(() => { 
    fetchData()
  }, [tahun])

  async function fetchData() {
    setLoading(true)
    const { data, error } = await supabase
      .from('sampah')
      .select('*')
      .gte('tanggal', `${tahun}-01-01`)
      .lte('tanggal', `${tahun}-12-31`)

    if (!error) setData(data)
    setLoading(false)
  }

  // 🧮 Helper: Hitung total berat per bulan
  const hitungTotal = (kategori, subKategori = null) => {
    const result = Array(12).fill(0)
    data.forEach(item => {
      if (item.kategori === kategori && item.sub_kategori === subKategori) {
        const bulanIndex = new Date(item.tanggal).getMonth()
        result[bulanIndex] += parseFloat(item.berat_kg)
      }
    })
    return result
  }

  // 📊 FUNGSI EXPORT EXCEL (INTI FITUR)
  const exportToExcel = async () => {
    const workbook = new ExcelJS.Workbook()
    const ws = workbook.addWorksheet('Laporan Sampah')

    // 1. Setup Lebar Kolom
    ws.columns = [
      { width: 25 }, // A: Kategori
      ...Array(12).fill({ width: 10 }), // B-M: 12 Bulan
      { width: 12 }  // N: Total
    ]

    // Style Border & Font Dasar
    const thinBorder = { top: {style:'thin'}, left: {style:'thin'}, bottom: {style:'thin'}, right: {style:'thin'} }
    const headerFont = { bold: true, size: 11, name: 'Arial' }
    const titleFont = { bold: true, size: 14, name: 'Arial' }

    // 2. HEADER / KOP SURAT (Baris 1-6)
    ws.mergeCells('A1:N1')
    const cellA1 = ws.getCell('A1')
    cellA1.value = 'LAPORAN PENGELOLAAN SAMPAH'
    cellA1.font = titleFont
    cellA1.alignment = { horizontal: 'center', vertical: 'middle' }
    
    ws.mergeCells('A2:N2')
    const cellA2 = ws.getCell('A2')
    cellA2.value = `${info.jenis || 'TPS / BANK SAMPAH'} - TAHUN ${tahun}`
    cellA2.font = { ...headerFont, size: 12 }
    cellA2.alignment = { horizontal: 'center', vertical: 'middle' }
    
    // Baris 3 kosong (spacer)
    ws.getRow(3).height = 10
    
    // Baris 4-6: Info Pengelola
    ws.getCell('A4').value = 'Nama Pengelola'
    ws.getCell('B4').value = `: ${info.nama || '-'}`
    ws.getCell('A5').value = 'Alamat'
    ws.getCell('B5').value = `: ${info.alamat || '-'}`
    ws.getCell('A6').value = 'No. HP'
    ws.getCell('B6').value = `: ${info.hp || '-'}`
    // // 2. HEADER / KOP SURAT (Baris 1-6)
    // ws.mergeCells('A1:N1')
    // ws.getCell('A1').value = 'LAPORAN PENGELOLAAN SAMPAH'
    // ws.getCell('A1').font = { ...titleFont, alignment: { horizontal: 'center' } }

    // ws.mergeCells('A2:N2')
    // ws.getCell('A2').value = `${info.jenis || 'TPS / BANK SAMPAH'} - TAHUN ${tahun}`
    // ws.getCell('A2').font = { ...headerFont, size: 12, alignment: { horizontal: 'center' } }

    // ws.mergeCells('A3:N3').value = '' // Spacer
    // ws.mergeCells('A4:B4').value = 'Nama Pengelola'
    // ws.getCell('C4').value = `: ${info.nama || '-'}`
    // ws.mergeCells('A5:B5').value = 'Alamat'
    // ws.getCell('C5').value = `: ${info.alamat || '-'}`
    // ws.mergeCells('A6:B6').value = 'No. HP'
    // ws.getCell('C6').value = `: ${info.hp || '-'}`

    // 3. SECTION 1: SAMPAH MASUK (Baris 8-10)
    let currentRow = 8
    ws.mergeCells(`A${currentRow}:N${currentRow}`)
    ws.getCell(`A${currentRow}`).value = '1. SAMPAH MASUK'
    ws.getCell(`A${currentRow}`).font = headerFont
    ws.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFE0F2F1'} } // Light Green

    currentRow++
    // Header Tabel
    const headers = ['Kategori', ...BULAN, 'Total (Kg)']
    headers.forEach((h, i) => {
      const cell = ws.getCell(currentRow, i + 1)
      cell.value = h
      cell.font = { ...headerFont, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FF16A34A'} } // Green 600
      cell.alignment = { horizontal: 'center', vertical: 'middle' }
      cell.border = thinBorder
    })

    currentRow++
    // Data Sampah Masuk
    const totalMasuk = hitungTotal('masuk')
    const grandTotalMasuk = totalMasuk.reduce((a,b) => a+b, 0)
    ws.getCell(currentRow, 1).value = 'Total Berat (Kg)'
    ws.getCell(currentRow, 1).font = headerFont
    ws.getCell(currentRow, 1).border = thinBorder
    
    totalMasuk.forEach((val, i) => {
      const cell = ws.getCell(currentRow, i + 2)
      cell.value = val > 0 ? val : null
      cell.numFmt = '#,##0.00'
      cell.alignment = { horizontal: 'center' }
      cell.border = thinBorder
    })
    const totalCell = ws.getCell(currentRow, 14)
    totalCell.value = grandTotalMasuk
    totalCell.numFmt = '#,##0.00'
    totalCell.font = headerFont
    totalCell.alignment = { horizontal: 'center' }
    totalCell.border = thinBorder

    // 4. SECTION 2: PEMILAHAN SAMPAH (Baris 12+)
    currentRow += 2
    ws.mergeCells(`A${currentRow}:N${currentRow}`)
    ws.getCell(`A${currentRow}`).value = '2. PEMILAHAN SAMPAH'
    ws.getCell(`A${currentRow}`).font = headerFont
    ws.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFE0F2F1'} }

    // Loop setiap sub-bagian (Daur Ulang, Plastik, dll)
    Object.entries(STRUKTUR_PEMILAHAN).forEach(([judulBagian, daftarKategori]) => {
      currentRow++
      ws.mergeCells(`A${currentRow}:N${currentRow}`)
      ws.getCell(`A${currentRow}`).value = judulBagian
      ws.getCell(`A${currentRow}`).font = { ...headerFont, italic: true }
      ws.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFF3F4F6'} } // Light Gray

      currentRow++
      // Header kecil untuk sub-bagian ini
      headers.forEach((h, i) => {
        const cell = ws.getCell(currentRow, i + 1)
        cell.value = h
        cell.font = { ...headerFont, size: 10 }
        cell.fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFD1FAE5'} } // Light Green 200
        cell.alignment = { horizontal: 'center' }
        cell.border = thinBorder
      })

      // Hitung total per bulan untuk bagian ini (untuk baris "Jumlah")
      const totalBagianPerBulan = Array(12).fill(0)
      daftarKategori.forEach(subKat => {
        const totals = hitungTotal(judulBagian.toLowerCase().split('. ')[1].replace(' ', '_'), subKat) // mapping kasar, better to use exact DB key
        // Fix mapping key:
        const dbKey = Object.keys(STRUKTUR_PEMILAHAN).find(k => STRUKTUR_PEMILAHAN[k] === daftarKategori) 
        // Actually, let's use the DB keys directly for accuracy:
        let dbKategori = ''
        if(judulBagian.includes('Daur Ulang')) dbKategori = 'daur_ulang'
        else if(judulBagian.includes('Kerajinan')) dbKategori = 'kerajinan'
        else if(judulBagian.includes('Plastik')) dbKategori = 'plastik'
        else if(judulBagian.includes('Kertas')) dbKategori = 'kertas'
        else if(judulBagian.includes('Lainnya')) dbKategori = 'lainnya'

        const totalsAccurate = hitungTotal(dbKategori, subKat)
        totalsAccurate.forEach((val, i) => totalBagianPerBulan[i] += val)

        currentRow++
        ws.getCell(currentRow, 1).value = subKat
        ws.getCell(currentRow, 1).border = thinBorder
        
        totalsAccurate.forEach((val, i) => {
          const cell = ws.getCell(currentRow, i + 2)
          cell.value = val > 0 ? val : null
          cell.numFmt = '#,##0.00'
          cell.alignment = { horizontal: 'center' }
          cell.border = thinBorder
        })
        
        const rowTotal = totalsAccurate.reduce((a,b) => a+b, 0)
        const tCell = ws.getCell(currentRow, 14)
        tCell.value = rowTotal > 0 ? rowTotal : null
        tCell.numFmt = '#,##0.00'
        tCell.alignment = { horizontal: 'center' }
        tCell.border = thinBorder
      })

      // Tambah Baris "Jumlah" untuk bagian ini
      currentRow++
      ws.getCell(currentRow, 1).value = 'JUMLAH'
      ws.getCell(currentRow, 1).font = headerFont
      ws.getCell(currentRow, 1).fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFFFF3CD'} } // Yellow
      ws.getCell(currentRow, 1).border = thinBorder

      totalBagianPerBulan.forEach((val, i) => {
        const cell = ws.getCell(currentRow, i + 2)
        cell.value = val > 0 ? val : null
        cell.numFmt = '#,##0.00'
        cell.font = headerFont
        cell.fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFFFF3CD'} }
        cell.alignment = { horizontal: 'center' }
        cell.border = thinBorder
      })
      const grandTotalBagian = totalBagianPerBulan.reduce((a,b) => a+b, 0)
      const gtCell = ws.getCell(currentRow, 14)
      gtCell.value = grandTotalBagian
      gtCell.numFmt = '#,##0.00'
      gtCell.font = headerFont
      gtCell.fill = { type: 'pattern', pattern:'solid', fgColor:{argb:'FFFFF3CD'} }
      gtCell.alignment = { horizontal: 'center' }
      gtCell.border = thinBorder
    })

    // 5. DOWNLOAD FILE
    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    saveAs(blob, `Laporan_Sampah_${info.nama || 'TPS'}_${tahun}.xlsx`)
  }

  // UI Render untuk Tabel di Layar (Tetap sama seperti sebelumnya)
  const renderBaris = (label, kategori, subKategori = null) => {
    const totals = hitungTotal(kategori, subKategori)
    const grandTotal = totals.reduce((a, b) => a + b, 0)
    return (
      <tr className="border-b border-emerald-100 hover:bg-emerald-50/50 transition-colors">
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
          <select value={tahun} onChange={(e) => setTahun(e.target.value)} className="border border-emerald-200 rounded-lg px-3 py-1 bg-white text-sm flex-1 sm:flex-none">
            <option value="2024">2024</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
          {/* TOMBOL EXPORT EXCEL */}
          <button 
            onClick={exportToExcel}
            disabled={data.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-bold px-4 py-2 rounded-lg text-sm flex items-center gap-2"
          >
            📥 Export Excel
          </button>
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
                {BULAN.map(b => <th key={b} className="p-2 border-r border-emerald-500">{b}</th>)}
                <th className="p-2 bg-emerald-800 sticky right-0 z-10 border-l border-emerald-500">Total</th>
              </tr>
            </thead>
            <tbody>
              {renderBaris('1. Sampah Masuk', 'masuk')}
              <tr><td colSpan="14" className="bg-emerald-100 font-bold p-2 text-emerald-900 sticky left-0 z-10">2. Pemilahan Sampah</td></tr>

              {Object.entries(STRUKTUR_PEMILAHAN).flatMap(([judul, kats]) => {
                let dbKey = judul.includes('Daur Ulang') ? 'daur_ulang' : judul.includes('Kerajinan') ? 'kerajinan' : judul.includes('Plastik') ? 'plastik' : judul.includes('Kertas') ? 'kertas' : 'lainnya'
                return [
                  <tr key={`${judul}-header`}>
                    <td colSpan="14" className="bg-gray-100 font-semibold p-2 text-sm text-gray-700">{judul}</td>
                  </tr>,
                  ...kats.map(sub => renderBaris(sub, dbKey, sub))
                ]
              })}
              {/* {Object.entries(STRUKTUR_PEMILAHAN).map(([judul, kats]) => {
                let dbKey = judul.includes('Daur Ulang') ? 'daur_ulang' : judul.includes('Kerajinan') ? 'kerajinan' : judul.includes('Plastik') ? 'plastik' : judul.includes('Kertas') ? 'kertas' : 'lainnya'
                return (
                  <React.Fragment key={judul}>
                    <tr><td colSpan="14" className="bg-gray-100 font-semibold p-2 text-sm text-gray-700">{judul}</td></tr>
                    {kats.map(sub => renderBaris(sub, dbKey, sub))}
                  </React.Fragment>
                )
              })} */}

              
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}