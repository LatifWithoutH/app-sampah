import { Routes, Route, Link, useLocation } from 'react-router-dom'
import FormInput from './components/FormInput'
import Rekap from './pages/Rekap'

function App() {
  const location = useLocation();

  const isActive = (path) => location.pathname === path 
    ? 'text-emerald-800 border-b-2 border-emerald-600' 
    : 'text-slate-500 hover:text-emerald-700';

  return (
    <div className="bg-emerald-50 min-h-screen pb-[max(5rem,env(safe-area-inset-bottom))]">
      <nav className="bg-white shadow-sm p-4 flex justify-around sticky top-0 z-20">
        <Link to="/" className={`font-bold text-lg pb-1 transition-colors ${isActive('/')}`}>
          📝 Input
        </Link>
        <Link to="/rekap" className={`font-bold text-lg pb-1 transition-colors ${isActive('/rekap')}`}>
          📊 Rekap
        </Link>
      </nav>

      <div className="max-w-4xl mx-auto p-4">
        <Routes>
          <Route path="/" element={<FormInput />} />
          <Route path="/rekap" element={<Rekap />} />
        </Routes>
      </div>
    </div>
  )
}

export default App