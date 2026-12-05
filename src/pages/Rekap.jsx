import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export default function Rekap() {
  const [tahun, setTahun] = useState('2026')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [tahun])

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

  const renderBaris = (label, kategori, subKategori = null) => {
    const totals = hitungTotal(kategori, subKategori)
    const grandTotal = totals.reduce((a, b) => a + b, 0)
    
    return (
      <tr className="border-b border-emerald-100 hover:bg-emerald-50/50 transition-colors">
        <td className="p-2 border-r border-emerald-100 font-medium bg-emerald-50 text-left sticky left-0 z-10 min-w-[120px]">
          {label}
        </td>
        {totals.map((val, i) => (
          <td key={i} className="p-2 border-r border-emerald-100 text-center angka-rekap text-slate-700">
            {val > 0 ? val.toFixed(1) : '-'}
          </td>
        ))}
        <td className="p-2 text-center font-bold bg-yellow-50 angka-rekap text-emerald-900 sticky right-0 z-10 border-l border-emerald-100">
          {grandTotal.toFixed(1)}
        </td>
      </tr>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-emerald-800">📊 Rekap Tahunan</h2>
        <select 
          value={tahun} 
          onChange={(e) => setTahun(e.target.value)}
          className="border border-emerald-200 rounded-lg px-3 py-1 bg-white text-sm"
        >
          <option value="2024">2024</option>
          <option value="2025">2025</option>
          <option value="2026">2026</option>
        </select>
      </div>

      {loading ? (
        <p className="text-center py-10 text-slate-500">⏳ Memuat data...</p>
      ) : data.length === 0 ? (
        <p className="text-center py-10 text-slate-500">Belum ada data untuk tahun {tahun}</p>
      ) : (
        <div className="overflow-x-auto rekap-scroll rounded-lg border border-emerald-100">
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
              <tr>
                <td colSpan="14" className="bg-emerald-100 font-bold p-2 text-emerald-900 sticky left-0 z-10">
                  2. Pemilahan Sampah
                </td>
              </tr>
              {renderBaris('a. Daur Ulang - Kaca', 'daur_ulang', 'Kaca')}
              {renderBaris('b. Daur Ulang - Logam', 'daur_ulang', 'Logam')}
              {renderBaris('c. Plastik - PET', 'plastik', 'PET')}
              {renderBaris('d. Plastik - HDPE', 'plastik', 'HDPE')}
              {renderBaris('e. Kertas - Kardus', 'kertas', 'Kardus')}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}