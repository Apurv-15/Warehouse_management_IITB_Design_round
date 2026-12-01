import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus, X } from "lucide-react";
import { ApiError, apiFetch, PaginatedResponse, Role, User } from "../api/client";
import { RoleBadge, StatusChip } from "../components/StatusChip";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import { formatRelativeTime } from "../lib/time";

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => apiFetch<PaginatedResponse<User>>("/api/users/"),
  });

  const [addOpen, setAddOpen] = useState(false);
  const [pwUser, setPwUser] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("TECHNICIAN");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/users/", {
        method: "POST",
        body: JSON.stringify({ username: username.trim(), password, role }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast(`User ${username.trim()} created.`);
      setAddOpen(false);
      setUsername("");
      setPassword("");
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Failed to create user.");
    },
  });

  const patchUserMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<User> }) =>
      apiFetch(`/api/users/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast("User updated.");
      setDeactivateTarget(null);
    },
    onError: (err) => {
      showToast(err instanceof ApiError ? err.message : "Failed to update user.", "error");
    },
  });

  const setPwMutation = useMutation({
    mutationFn: ({ id, pw }: { id: number; pw: string }) =>
      apiFetch(`/api/users/${id}/set-password/`, {
        method: "POST",
        body: JSON.stringify({ password: pw }),
      }),
    onSuccess: () => {
      showToast("Password updated.");
      setPwUser(null);
      setNewPassword("");
      setConfirmPassword("");
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Failed to reset password.");
    },
  });

  const pwValid = password.length >= 12 && !/\s/.test(password);

  if (isLoading) {
    return <div className="text-sm text-slate-500">Loading users...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500">
            Manage warehouse accounts, roles, and access.
          </p>
        </div>
        <button
          type="button"
          data-testid="user-add"
          onClick={() => {
            setFormError(null);
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm hover:bg-amber-400 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Add user
        </button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-[#E5E7EB]">
            <tr>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.results || []).map((u) => {
              const isSelf = u.id === currentUser?.id;
              return (
                <tr key={u.id} data-testid={`user-row-${u.username}`}>
                  <td className="py-3 px-4 font-medium">
                    <div className="flex items-center gap-2">
                      <span>{u.username}</span>
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          You
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <RoleBadge role={u.role} />
                      <select
                        data-testid="user-role-select"
                        aria-label={`Role for ${u.username}`}
                        value={u.role}
                        onChange={(e) =>
                          patchUserMutation.mutate({
                            id: u.id,
                            payload: { role: e.target.value as Role },
                          })
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="AUDITOR">AUDITOR</option>
                        <option value="TECHNICIAN">TECHNICIAN</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <StatusChip
                      label={u.is_active ? "Active" : "Deactivated"}
                      tone={u.is_active ? "free" : "neutral"}
                    />
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-xs">
                    {u.last_login ? formatRelativeTime(u.last_login) : "Never"}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPwUser(u);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Reset password
                    </button>
                    <button
                      type="button"
                      data-testid="user-deactivate"
                      disabled={isSelf}
                      onClick={() => {
                        if (u.is_active) {
                          setDeactivateTarget(u);
                        } else {
                          patchUserMutation.mutate({
                            id: u.id,
                            payload: { is_active: true },
                          });
                        }
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 ${
                        u.is_active
                          ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add User Drawer */}
      <Dialog.Root open={addOpen} onOpenChange={setAddOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/40" />
          <Dialog.Content className="fixed z-50 top-0 right-0 bottom-0 w-full max-w-sm bg-white border-l border-[#E5E7EB] p-6 shadow-xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="text-lg font-semibold">
                Add user
              </Dialog.Title>
              <Dialog.Close className="p-2 rounded-lg text-slate-400">
                <X className="w-5 h-5" />
              </Dialog.Close>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700"
              >
                {formError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4 flex-1"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Username</label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="TECHNICIAN">TECHNICIAN</option>
                  <option value="AUDITOR">AUDITOR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Initial password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="mt-1.5 flex items-center gap-2 text-xs">
                  <span
                    className={`h-1.5 flex-1 rounded-full ${
                      pwValid ? "bg-emerald-500" : "bg-amber-400"
                    }`}
                  />
                  <span className="text-slate-500">12+ chars, no spaces</span>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <Dialog.Close className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                  Cancel
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm"
                >
                  {createMutation.isPending ? "Creating..." : "Create user"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Reset Password Dialog */}
      <Dialog.Root open={Boolean(pwUser)} onOpenChange={(o) => !o && setPwUser(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
          <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-sm bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <Dialog.Title className="text-base font-semibold">
              Reset password: {pwUser?.username}
            </Dialog.Title>
            {formError && (
              <div role="alert" className="text-sm text-rose-700 bg-rose-50 p-2 rounded">
                {formError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newPassword !== confirmPassword) {
                  setFormError("Passwords do not match.");
                  return;
                }
                if (pwUser) setPwMutation.mutate({ id: pwUser.id, pw: newPassword });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-sm font-medium mb-1">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Confirm password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                  Cancel
                </Dialog.Close>
                <button
                  type="submit"
                  data-testid="password-reset-submit"
                  disabled={setPwMutation.isPending}
                  className="rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm"
                >
                  Save password
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Deactivate Confirmation Dialog */}
      <Dialog.Root
        open={Boolean(deactivateTarget)}
        onOpenChange={(o) => !o && setDeactivateTarget(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
          <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-sm bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <Dialog.Title className="text-base font-semibold">
              Deactivate {deactivateTarget?.username}?
            </Dialog.Title>
            <p className="text-sm text-slate-600">
              They will lose access immediately. Their history is kept.
            </p>
            <div className="flex justify-end gap-2">
              <Dialog.Close className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancel
              </Dialog.Close>
              <button
                type="button"
                onClick={() =>
                  deactivateTarget &&
                  patchUserMutation.mutate({
                    id: deactivateTarget.id,
                    payload: { is_active: false },
                  })
                }
                className="rounded-lg bg-rose-600 text-white px-4 py-2 text-sm font-semibold"
              >
                Deactivate
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
