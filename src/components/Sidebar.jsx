import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, Cross, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { roleOf } from "../services/clinicStore";
import { workspaceNav } from "../config/navigation";

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = workspaceNav.filter((i) => i[4].includes(roleOf(user)));
  return (
    <aside className={`app-sidebar${open ? " open" : ""}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Cross size={20} />
        </div>
        <div>
          <div className="sidebar-logo-text">MediCare</div>
          <div className="sidebar-logo-sub">CLINIC WORKSPACE</div>
        </div>
        <button
          type="button"
          className="clinic-mobile-close"
          aria-label="Đóng menu"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <nav className="sidebar-nav">
        {[...new Set(items.map((i) => i[0]))].map((section) => (
          <div key={section}>
            <div className="sidebar-section-label">{section}</div>
            {items
              .filter((i) => i[0] === section)
              .map(([, label, to, Icon]) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar-nav-item${isActive ? " active" : ""}`
                  }
                >
                  <span className="nav-icon">
                    <Icon size={18} />
                  </span>
                  <span>{label}</span>
                </NavLink>
              ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-nav-item w-100"
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
        >
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
