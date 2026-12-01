import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/RoleGate";
import { ToastProvider } from "./components/ToastProvider";
import { AuthProvider } from "./context/AuthContext";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { MovementsPage } from "./pages/MovementsPage";
import { PalletsPage } from "./pages/PalletsPage";
import { ShuttlePage } from "./pages/ShuttlePage";
import { UsersPage } from "./pages/UsersPage";
import { WarehouseMapPage } from "./pages/WarehouseMapPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F6F8] p-4 text-center space-y-3">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-500">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        to="/"
        className="rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm"
      >
        Back to Map
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<WarehouseMapPage />} />
                <Route path="shuttle" element={<ShuttlePage />} />
                <Route
                  path="dashboard"
                  element={
                    <ProtectedRoute roles={["AUDITOR", "ADMIN"]}>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="pallets"
                  element={
                    <ProtectedRoute roles={["AUDITOR", "ADMIN"]}>
                      <PalletsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="movements"
                  element={
                    <ProtectedRoute roles={["AUDITOR", "ADMIN"]}>
                      <MovementsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="users"
                  element={
                    <ProtectedRoute roles={["ADMIN"]}>
                      <UsersPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
