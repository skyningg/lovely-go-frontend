
import { Routes, Route } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import Productos from "./pages/Productos";
import Clientes from "./pages/Clientes";
import Servicios from "./pages/Servicios";
import Cotizaciones from "./pages/Cotizaciones";
import Pedidos from "./pages/Pedidos";
import Entregas from "./pages/Entregas";

function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-container">
        <Header />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/servicios" element={<Servicios />} />
            <Route path="/cotizaciones" element={<Cotizaciones />} />
            <Route path="/pedidos" element={<Pedidos />} />
            <Route path="/entregas" element={<Entregas />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
