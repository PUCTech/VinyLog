import { Routes, Route } from 'react-router-dom'
import ProtectedRoutes from './components/ProtectedRoutes'
import Explore from './pages/Explore'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import Wishlist from './pages/Wishlist'
import Reviews from './pages/Reviews'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/entrar" element={<Landing login />} />
      <Route element={<ProtectedRoutes />}>
        <Route path="/explorar" element={<Explore />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/lista-de-desejos" element={<Wishlist />} />
        <Route path="/minhas-resenhas" element={<Reviews />} />
      </Route>
    </Routes>
  )
}

export default App
