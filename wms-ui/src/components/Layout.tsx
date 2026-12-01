import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Grid3X3,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const navItems = [
    { to: "/", label: "Warehouse Map", icon: Grid3X3, show: true },
    { to: "/shuttle", label: "Shuttle Status", icon: Bot, show: true },
    {
      to: "/dashboard",
      label: "Auditor Dashboard",
      icon: BarChart3,
      show: user.role === "AUDITOR" || user.role === "ADMIN",
    },
    {
      to: "/admin/users",
      label: "User Admin",
      icon: Users,
      show: user.role === "ADMIN",
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-semibold tracking-tight text-white">
              WMS 5×5
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition ${
                      isActive
                        ? "bg-slate-800 text-white"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <span className="text-xs px-2 py-1 rounded bg-slate-800 text-slate-200">
              {user.username} · {user.role}
            </span>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-sm text-slate-300 hover:text-white px-2.5 py-1.5 rounded hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation"
            className="md:hidden p-2 rounded text-slate-300 hover:text-white hover:bg-slate-800"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-800 px-4 py-3 space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? "bg-slate-800 text-white" : "text-slate-300"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-300">
                {user.username} ({user.role})
              </span>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-sm text-slate-200 px-2.5 py-1 rounded bg-slate-800"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
