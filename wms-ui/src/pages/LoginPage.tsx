import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Grid3X3, PackageCheck } from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(username.trim(), password);
      navigate(nextPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setError("Too many attempts. Wait a minute and try again.");
        } else if (err.status === 401) {
          setError("Incorrect username or password.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2 bg-white">
      {/* Left geometric illustration panel (desktop) */}
      <div className="hidden md:flex flex-col justify-between bg-[#F7F7F7] p-10 border-r border-[#D6D6D6]">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-full bg-[#E0A533] text-black">
            <PackageCheck className="w-5 h-5" />
          </span>
          <span className="font-medium text-lg tracking-[-0.8px] text-black">WMS</span>
        </div>

        <div className="flex items-center justify-center my-auto">
          <div className="grid grid-cols-2 gap-8 items-center justify-items-center">
            {/* Purple rectangle */}
            <div className="w-24 h-28 rounded-2xl bg-[#8B5CF6] shadow-md flex flex-col items-center justify-center gap-3">
              <div className="flex gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
              </div>
              <span className="w-8 h-1 rounded-full bg-white/70" />
            </div>

            {/* Orange semicircle */}
            <div className="w-28 h-14 rounded-t-full bg-[#F97316] shadow-md flex items-center justify-center gap-3 pt-2">
              <span className="w-2 h-2 rounded-full bg-white" />
              <span className="w-2 h-2 rounded-full bg-white" />
            </div>

            {/* Yellow organic blob */}
            <div className="w-24 h-24 rounded-[42%_58%_55%_45%/48%_45%_55%_52%] bg-[#FACC15] shadow-md flex flex-col items-center justify-center gap-2">
              <div className="flex gap-3">
                <span className="w-3 h-3 rounded-full border-2 border-black/80" />
                <span className="w-3 h-3 rounded-full border-2 border-black/80" />
              </div>
              <span className="w-5 h-2.5 border-t-2 border-black/80 rounded-t-full mt-1" />
            </div>

            {/* Black rectangle */}
            <div className="w-24 h-28 rounded-2xl bg-[#0F172A] shadow-md flex flex-col items-center justify-center gap-3">
              <div className="flex gap-3">
                <span className="w-3 h-3 rounded-full bg-white flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-black" />
                </span>
                <span className="w-3 h-3 rounded-full bg-white flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-black" />
                </span>
              </div>
              <span className="w-5 h-2 border-b-2 border-white rounded-b-full" />
            </div>
          </div>
        </div>

        <div className="space-y-2 mt-6">
          <h1 className="text-[28px] font-normal leading-[1.2] tracking-[-1.2px] text-black">
            5×5 Warehouse Floor &amp; Shuttle Control
          </h1>
          <p className="text-sm text-[#5E5E5E]">
            Track pallet placement, shuttle status, and daily occupancy in real
            time across desktop and mobile.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-[32px] font-normal tracking-[-1.6px] leading-[1.35] text-black">
              Sign in
            </h2>
            <p className="text-sm text-[#5E5E5E] mt-1">
              Enter your warehouse credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Username
              </label>
              <input
                id="username"
                data-testid="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  data-testid="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                data-testid="login-error"
                className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              data-testid="login-submit"
              disabled={pending}
              className="w-full rounded-full bg-black text-white font-medium py-3 text-sm hover:bg-neutral-800 disabled:opacity-50 min-h-[48px] transition"
            >
              {pending ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
