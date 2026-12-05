import { useState } from 'react'
import { supabase } from '../lib/supabase'

// Data sub kategori (sama kayak versi HTML dulu)
const SUB_KATEGORI = {
  daur_ulang: ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'],
  kerajinan:  ['Kaca', 'Kain Tekstil', 'Logam', 'Karet/Kulit', 'Lainnya'],
  plastik:    ['PET', 'HDPE', 'LDPE', 'PP', 'PS', 'PVC', 'Fleksibel', 'Lainnya'],
  kertas:     ['Kardus', 'Karton', 'HVS', 'UBC', 'Lainnya'],
  lainnya:    ['Pakan Ternak', 'Sisa Makanan', 'Ranting/Daun', 'Residu']
}

export default function FormInput() {
  // 🎯 INI NAMANYA STATE. 
  // Kalau nilai state berubah, tampilan (UI) otomatis ikut berubah (re-render).
  const [kategori, setKategori] = useState('')
  const [subKategori, setSubKategori] = useState('')
  const [berat, setBerat] = useState('')
  const [catatan, setCatatan] = useState('')
  const [status, setStatus] = useState('')

  // Fungsi buat handle tombol Simpan
  const handleSubmit = async (e) => {
    e.preventDefault() // Mencegah halaman reload
    
    setStatus('⏳ Menyimpan...')

    const data = {
      tanggal: new Date().toISOString().split('T')[0], // Tanggal hari ini
      kategori: kategori,
      sub_kategori: kategori === 'masuk' ? null : subKategori,
      berat_kg: parseFloat(berat),
      catatan: catatan || null
    }

    // Coba kirim ke Supabase
    const { error } = await supabase.from('sampah').insert([data])

    if (error) {
      setStatus('❌ Gagal: ' + error.message)
    } else {
      setStatus('✅ Berhasil disimpan!')
      // Reset form jadi kosong lagi
      setKategori('')
      setSubKategori('')
      setBerat('')
      setCatatan('')
    }

    // Hilangkan pesan status setelah 3 detik
    setTimeout(() => setStatus(''), 3000)
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow p-4 space-y-4">
      
      {/* Kategori Utama */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">📦 Jenis Pencatatan</label>
        <select 
          value={kategori} 
          onChange={(e) => setKategori(e.target.value)} // <-- Setiap dipilih, update state 'kategori'
          required
          className="w-full border-2 border-green-200 rounded-lg px-3 bg-white focus:border-green-500 focus:outline-none"
        >
          <option value="">-- Pilih Jenis --</option>
          <option value="masuk">1. Sampah Masuk (Total)</option>
          <option value="daur_ulang">2a. Daur Ulang</option>
          <option value="kerajinan">2b. Kerajinan</option>
          <option value="plastik">2c. Plastik</option>
          <option value="kertas">2d. Kertas</option>
          <option value="lainnya">2e. Lainnya</option>
        </select>
      </div>

      {/* Sub Kategori (Muncul otomatis kalau bukan 'masuk') */}
      {kategori && kategori !== 'masuk' && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">🏷️ Sub Kategori</label>
          <select 
            value={subKategori} 
            onChange={(e) => setSubKategori(e.target.value)}
            required
            className="w-full border-2 border-green-200 rounded-lg px-3 bg-white focus:border-green-500 focus:outline-none"
          >
            <option value="">-- Pilih Sub --</option>
            {SUB_KATEGORI[kategori].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
      )}

      {/* Berat */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">⚖️ Berat (kg)</label>
        <input 
          type="number" 
          step="0.01" 
          min="0" 
          required 
          value={berat}
          onChange={(e) => setBerat(e.target.value)}
          placeholder="Contoh: 12.5"
          className="w-full border-2 border-green-200 rounded-lg px-3 focus:border-green-500 focus:outline-none" 
        />
      </div>

      {/* Catatan */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">📝 Catatan (opsional)</label>
        <input 
          type="text" 
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Misal: dari warga RT 03"
          className="w-full border-2 border-green-200 rounded-lg px-3 focus:border-green-500 focus:outline-none" 
        />
      </div>

      {/* Tombol Simpan */}
      <button 
        type="submit"
        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl shadow active:scale-95 transition"
      >
        💾 Simpan Data
      </button>

      {/* Pesan Status */}

      {status && (
        <div className={`mt-4 text-center text-sm font-bold p-3 rounded-xl transition-all ${
          status.includes('✅') ? 'bg-emerald-100 text-emerald-800' :
          status.includes('❌') ? 'bg-red-100 text-red-800' :
          'bg-blue-100 text-blue-800'
        }`}>
          {status}
        </div>
      )}
    </form>
  )
}