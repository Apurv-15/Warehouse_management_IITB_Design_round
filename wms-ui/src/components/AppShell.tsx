import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { LogOut, MoreHorizontal, PackageCheck, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getNavForRole } from "../lib/navConfig";
import { RoleBadge } from "./StatusChip";

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  if (!user) return null;

  const navItems = getNavForRole(user.role);
  const primaryMobileItems = navItems.slice(0, 3);
  const overflowMobileItems = navItems.slice(3);

  const currentNav = navItems.find((n) =>
    n.to === "/" ? location.pathname === "/" : location.pathname.startsWith(n.to)
  );
  const showBreadcrumb = location.pathname !== "/" && currentNav;

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      {/* Desktop & Tablet Top Header */}
      <header className="sticky top-0 z-30 h-[60px] bg-white/95 backdrop-blur-sm border-b border-[#D6D6D6] px-4 md:px-6 flex items-center justify-between rounded-none">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-medium text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0A533] rounded-full px-1"
          >
            <span className="p-1.5 rounded-full bg-[#E0A533] text-black">
              <PackageCheck className="w-4 h-4" />
            </span>
            <span className="tracking-[-0.8px] text-[18px]">WMS</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold font-inter text-[#5E5E5E] hidden sm:inline">
              {user.username}
            </span>
            <span data-testid="user-role">
              <RoleBadge role={user.role} />
            </span>
          </div>
          <button
            type="button"
            data-testid="logout-button"
            onClick={logout}
            className="hidden md:inline-flex items-center gap-1.5 text-sm text-black hover:bg-[#F7F7F7] px-3.5 py-1.5 rounded-full border border-[#D6D6D6] min-h-[36px] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Tablet (768-1023px) collapsed icon sidebar & Desktop (>=1024px) full sidebar */}
        <aside className="hidden md:flex flex-col w-16 lg:w-56 bg-white border-r border-[#D6D6D6] shrink-0 py-5 px-2 lg:px-3 gap-1.5">
          {navItems.map(({ to, label, testId, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              data-testid={testId}
              title={label}
              className={({ isActive }) =>
                `flex items-center justify-center lg:justify-start gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0A533] ${
                  isActive
                    ? "bg-black text-white"
                    : "text-[#5E5E5E] hover:bg-[#F7F7F7] hover:text-black"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 md:p-8 pb-24 md:pb-12 max-w-[1024px] w-full mx-auto">
          {showBreadcrumb && (
            <nav aria-label="Breadcrumb" className="text-[13px] font-inter font-bold text-[#5E5E5E] mb-4">
              <Link to="/" className="hover:text-black hover:underline">
                Warehouse Map
              </Link>{" "}
              <span aria-hidden="true">›</span>{" "}
              <span className="text-black">{currentNav.label}</span>
            </nav>
          )}
          <Outlet />
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white border-t border-[#D6D6D6] grid grid-cols-4"
      >
        {primaryMobileItems.map(({ to, shortLabel, testId, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            data-testid={testId}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium min-h-[44px] ${
                isActive ? "text-black font-semibold" : "text-[#5E5E5E]"
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#5E5E5E] min-h-[44px]"
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/40" />
          <Dialog.Content className="fixed bottom-0 inset-x-0 z-50 bg-white rounded-t-2xl p-5 space-y-3 border-t border-[#E5E7EB]">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-base font-semibold">Menu</Dialog.Title>
              <Dialog.Close className="p-2 rounded-lg text-slate-500">
                <X className="w-5 h-5" />
              </Dialog.Close>
            </div>
            <div className="space-y-1">
              {overflowMobileItems.map(({ to, label, testId, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  data-testid={testId}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 min-h-[44px]"
                >
                  <Icon className="w-5 h-5" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 min-h-[44px]"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout ({user.username})</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
