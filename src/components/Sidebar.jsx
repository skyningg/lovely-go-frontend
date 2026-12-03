
import {
  LayoutDashboard,
  Package,
  Users,
  BriefcaseBusiness,
  Calculator,
  ShoppingBag,
  Truck,
  Heart
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Productos", path: "/productos", icon: Package },
  { name: "Clientes", path: "/clientes", icon: Users },
  { name: "Servicios", path: "/servicios", icon: BriefcaseBusiness },
  { name: "Cotizaciones", path: "/cotizaciones", icon: Calculator },
  { name: "Pedidos", path: "/pedidos", icon: ShoppingBag },
  { name: "Entregas", path: "/entregas", icon: Truck },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Heart size={23} />
        </div>
        <div>
          <h2>Lovely GO</h2>
          <span>Management System</span>
        </div>
      </div>

      <div className="sidebar-section">
        <span className="sidebar-label">MENÚ PRINCIPAL</span>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <Heart size={15} />
        <span>Made with love</span>
      </div>
    </aside>
  );
}

export default Sidebar;
