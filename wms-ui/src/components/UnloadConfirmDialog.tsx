import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { ApiError, apiFetch, WarehouseLocation } from "../api/client";
import { useToast } from "./ToastProvider";

export function UnloadConfirmDialog({
  location,
  open,
  onOpenChange,
  onUnloaded,
}: {
  location: WarehouseLocation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnloaded: () => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: (code: string) =>
      apiFetch(`/api/locations/${code}/unload/`, { method: "POST" }),
    onSuccess: (_res, code) => {
      queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      showToast(`${location?.pallet?.pallet_number || "Pallet"} unloaded from ${code}.`);
      onOpenChange(false);
      onUnloaded();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "LOCATION_EMPTY") {
        queryClient.invalidateQueries({ queryKey: ["warehouse"] });
        showToast("This slot is already empty.", "error");
        onOpenChange(false);
      } else {
        showToast(err instanceof ApiError ? err.message : "Unload failed.", "error");
      }
    },
  });

  if (!location || !location.pallet) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-sm bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-xl space-y-4">
          <Dialog.Title className="text-base font-semibold text-slate-900">
            Unload {location.pallet.pallet_number} from {location.code}?
          </Dialog.Title>
          <p className="text-sm text-slate-600">
            This removes the pallet ({location.pallet.item_name}, qty{" "}
            {location.pallet.quantity}) from warehouse stock. The shuttle will
            return it to A1.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Dialog.Close className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 min-h-[44px]">
              Cancel
            </Dialog.Close>
            <button
              type="button"
              data-testid="unload-confirm"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(location.code)}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 text-white px-4 py-2 text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 min-h-[44px]"
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Unload to transfer point
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
