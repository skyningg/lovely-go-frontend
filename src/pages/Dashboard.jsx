
import { useEffect, useState } from "react";
import {
  Package,
  Users,
  ShoppingBag,
  Truck,
  Heart,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";

const initialStatistics = [
  {
    title: "Productos",
    description: "En tu catálogo",
    icon: Package,
    color: "pink",
    path: "/productos",
    key: "productos",
  },
  {
    title: "Clientes",
    description: "Personas que confían en ti",
    icon: Users,
    color: "green",
    path: "/clientes",
    key: "clientes",
  },
  {
    title: "Pedidos",
    description: "Compras registradas",
    icon: ShoppingBag,
    color: "pink",
    path: "/pedidos",
    key: "pedidos",
  },
  {
    title: "Entregas",
    description: "Envíos y entregas registrados",
    icon: Truck,
    color: "green",
    path: "/entregas",
    key: "entregas",
  },
];

function getCount(data) {
  if (Array.isArray(data)) return data.length;
  if (Array.isArray(data?.results)) return data.results.length;
  return 0;
}

function Dashboard() {
  const [counts, setCounts] = useState({
    productos: 0,
    clientes: 0,
    pedidos: 0,
    entregas: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStatistics = async () => {
      try {
        const [productos, clientes, pedidos, entregas] = await Promise.all([
          api.get("productos/"),
          api.get("clientes/"),
          api.get("pedidos/"),
          api.get("entregas/"),
        ]);

        setCounts({
          productos: getCount(productos.data),
          clientes: getCount(clientes.data),
          pedidos: getCount(pedidos.data),
          entregas: getCount(entregas.data),
        });
      } catch (error) {
        console.error("Error al cargar el resumen de Lovely GO:", error);
      } finally {
        setLoading(false);
      }
    };

    loadStatistics();
  }, []);

  return (
    <div className="dashboard">
      <section className="welcome-card">
        <div>
          <span>LOVELY GO</span>
          <h1>Todo sobre mi GO en un solo lugar ♡</h1>
          <p>
            Organización tus mis productos, clientes, cotizaciones, pedidos
            y entregas desde mi propio espacio diseñado.
          </p>
        </div>

        <Heart size={65} strokeWidth={1.2} />
      </section>

      <section className="dashboard-overview">
        <div className="section-heading">
          <div>
            <h2>Tu espacio de trabajo</h2>
            <p>Un pequeño resumen de lo que tienes organizado.</p>
          </div>
        </div>

        <div className="statistics-grid">
          {initialStatistics.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                to={stat.path}
                className={`stat-card stat-${stat.color}`}
                key={stat.key}
              >
                <div className="stat-top">
                  <div className="stat-icon">
                    <Icon size={21} />
                  </div>
                  <ArrowRight size={18} className="stat-arrow" />
                </div>

                <h3>
                  {loading ? "—" : counts[stat.key]}
                </h3>
                <strong>{stat.title}</strong>
                <p>{stat.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="dashboard-note">
        <Heart size={19} />
        <span>Detrás de cada GO hay muchos pequeños detalles ♡</span>
      </div>
    </div>
  );
}

export default Dashboard;
