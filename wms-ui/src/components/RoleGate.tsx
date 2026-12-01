import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { Role } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function RoleGate({
  roles,
  children,
}: {
  roles: Role[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return null;
  return <>{children}</>;
}

export function ProtectedRoute({
  roles,
  children,
}: {
  roles?: Role[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6F8] text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 max-w-md mx-auto mt-12 text-center space-y-3">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">
          You don&apos;t have access to this page.
        </h1>
        <p className="text-sm text-slate-500">
          Your current role ({user.role}) does not have permission to view this
          section.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm hover:bg-amber-400"
        >
          Back to Map
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
