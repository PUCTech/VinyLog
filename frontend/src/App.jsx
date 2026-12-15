import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing"; 
import Wishlist from './pages/Wishlist'  

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />   
      <Route path="/entrar" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/lista-de-desejos" element={<Wishlist />} />
    </Routes>
  );
}
export default App;