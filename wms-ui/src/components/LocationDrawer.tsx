import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRightLeft, Package, Plus, Trash2, X } from "lucide-react";
import { WarehouseLocation } from "../api/client";
import { formatRelativeTime } from "../lib/time";
import { StatusChip } from "./StatusChip";

export function LocationDrawer({
  location,
  open,
  onOpenChange,
  canOperate,
  onLoadHere,
  onUnloadClick,
  wasUnloadedNotice,
}: {
  location: WarehouseLocation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canOperate: boolean;
  onLoadHere: (code: string) => void;
  onUnloadClick: (location: WarehouseLocation) => void;
  wasUnloadedNotice?: boolean;
}) {
  if (!location) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/40" />
        <Dialog.Content
          data-testid="location-drawer"
          className="fixed z-50 bg-white border-[#E5E7EB] shadow-xl flex flex-col
            bottom-0 inset-x-0 max-h-[82vh] rounded-t-2xl border-t
            md:top-0 md:right-0 md:left-auto md:bottom-0 md:w-[380px] md:max-h-none md:rounded-none md:border-l md:border-t-0"
        >
          {/* Mobile drag handle */}
          <div className="md:hidden flex justify-center pt-2.5 pb-1">
            <span className="w-10 h-1 rounded-full bg-slate-300" />
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Dialog.Title className="text-lg font-semibold text-slate-900">
                Slot {location.code}
              </Dialog.Title>
              {location.is_transfer_point ? (
                <StatusChip label="TRANSFER" tone="neutral" />
              ) : location.occupied ? (
                <StatusChip label="IN USE" tone="occupied" />
              ) : (
                <StatusChip label="FREE" tone="free" />
              )}
            </div>
            <Dialog.Close
              aria-label="Close details"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-4 text-sm">
            {wasUnloadedNotice && (
              <div
                role="status"
                className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900 text-xs"
              >
                This pallet was unloaded by someone else.
              </div>
            )}

            {location.is_transfer_point ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex items-center gap-3">
                  <ArrowRightLeft className="w-5 h-5 text-slate-600 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">
                      Transfer Point A1
                    </p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Pallets enter and leave the warehouse here. A1 never
                      stores stock at rest.
                    </p>
                  </div>
                </div>
              </div>
            ) : location.occupied && location.pallet ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#E5E7EB] p-4 space-y-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-[#FFF1F2] text-[#E11D48]">
                      <Package className="w-5 h-5" />
                    </div>
                    <div>
                      <div
                        data-testid="pallet-number"
                        className="font-mono font-semibold text-base text-slate-900"
                      >
                        {location.pallet.pallet_number}
                      </div>
                      <div className="text-xs text-slate-500">
                        {location.pallet.item_name}
                      </div>
                    </div>
                  </div>

                  <dl className="space-y-2 border-t border-slate-200 pt-3">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Barcode</dt>
                      <dd className="font-mono text-slate-900">
                        {location.pallet.barcode}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Quantity</dt>
                      <dd className="font-semibold text-slate-900">
                        {location.pallet.quantity}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Loaded by</dt>
                      <dd className="text-slate-900">
                        {location.pallet.loaded_by_username}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Loaded at</dt>
                      <dd
                        title={new Date(location.pallet.loaded_at).toLocaleString()}
                        className="text-slate-900"
                      >
                        {formatRelativeTime(location.pallet.loaded_at)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {canOperate && (
                  <div className="pt-2">
                    <button
                      type="button"
                      data-testid="unload-open"
                      onClick={() => onUnloadClick(location)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-4 py-2.5 text-sm font-semibold hover:bg-rose-100 min-h-[44px]"
                    >
                      <Trash2 className="w-4 h-4" />
                      Unload pallet
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#ECFDF5] border border-emerald-200 p-4">
                  <p className="font-semibold text-[#059669]">
                    Empty slot {location.code}
                  </p>
                  <p className="text-xs text-emerald-800 mt-1">
                    Ready for a pallet load from transfer point A1.
                  </p>
                </div>
                {canOperate && (
                  <button
                    type="button"
                    onClick={() => onLoadHere(location.code)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F59E0B] text-[#141414] px-4 py-2.5 text-sm font-semibold hover:bg-amber-400 min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    Load pallet here
                  </button>
                )}
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
