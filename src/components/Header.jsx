
import { Bell, Search, UserRound } from "lucide-react";

function Header() {
  return (
    <header className="header">
      <div className="header-search">
        <Search size={18} />
        <input
          type="text"
          placeholder="Buscar..."
        />
      </div>

      <div className="header-user">
        <button className="notification-button" aria-label="Notificaciones">
          <Bell size={19} />
        </button>

        <div className="user-avatar">
          <UserRound size={20} />
        </div>

        <div className="user-info">
          <strong>Administrador</strong>
          <span>Lovely GO</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
