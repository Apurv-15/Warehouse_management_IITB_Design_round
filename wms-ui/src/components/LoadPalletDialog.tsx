import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import { ApiError, apiFetch, WarehouseLocation } from "../api/client";
import { useToast } from "./ToastProvider";

const DRAFT_KEY = "wms_load_draft";

export function LoadPalletDialog({
  open,
  onOpenChange,
  freeLocations,
  initialDestination,
  onLoaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  freeLocations: WarehouseLocation[];
  initialDestination?: string;
  onLoaded: (locationCode: string) => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setStep(1);
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPalletNumber(parsed.palletNumber || "");
        setBarcode(parsed.barcode || "");
        setItemName(parsed.itemName || "");
        setQuantity(parsed.quantity || "1");
      }
    } catch {
      // ignore
    }
    const fallbackDest =
      initialDestination || (freeLocations.length > 0 ? freeLocations[0].code : "");
    setDestination(fallbackDest);
  }, [open, initialDestination, freeLocations]);

  useEffect(() => {
    if (!open) return;
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ palletNumber, barcode, itemName, quantity })
    );
  }, [open, palletNumber, barcode, itemName, quantity]);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/pallets/", {
        method: "POST",
        body: JSON.stringify({
          pallet_number: palletNumber.trim(),
          barcode: barcode.trim(),
          item_name: itemName.trim(),
          quantity: Number(quantity),
          location_code: destination,
        }),
      }),
    onSuccess: () => {
      const storedPallet = palletNumber.trim();
      const storedDest = destination;
      sessionStorage.removeItem(DRAFT_KEY);
      setPalletNumber("");
      setBarcode("");
      setItemName("");
      setQuantity("1");
      setStep(1);
      setError(null);
      setFieldErrors({});
      queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      showToast(`Pallet ${storedPallet} stored at ${storedDest}`);
      onLoaded(storedDest);
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors);
        if (err.code === "DUPLICATE_PALLET") {
          setStep(1);
          setError(err.message);
        } else if (err.code === "LOCATION_OCCUPIED") {
          queryClient.invalidateQueries({ queryKey: ["warehouse"] });
          setStep(2);
          setError(`${destination} was just taken. Pick another location.`);
        } else {
          setError(err.message);
        }
      } else {
        setError("Failed to load pallet.");
      }
    },
  });

  const handleNext = () => {
    setError(null);
    setFieldErrors({});
    if (step === 1) {
      if (!palletNumber.trim() || !barcode.trim() || !itemName.trim()) {
        setError("All pallet fields are required.");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 10000) {
        setError("Quantity must be a whole number between 1 and 10,000.");
        return;
      }
      if (!destination) {
        setError("Please select a free destination.");
        return;
      }
      setStep(3);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/50" />
        <Dialog.Content
          data-testid="load-dialog"
          className="fixed z-50 bg-white shadow-xl flex flex-col
            inset-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-md md:rounded-2xl md:border md:border-[#E5E7EB]"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <Dialog.Title className="text-base font-semibold text-slate-900">
                Load Pallet
              </Dialog.Title>
              <p className="text-xs text-slate-500">Step {step} of 3</p>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          <div className="p-5 flex-1 overflow-y-auto space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Pallet number
                  </label>
                  <input
                    data-testid="load-pallet-number"
                    value={palletNumber}
                    onChange={(e) => setPalletNumber(e.target.value)}
                    placeholder="e.g. P-2001"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm"
                  />
                  {fieldErrors.pallet_number && (
                    <p className="text-xs text-rose-600 mt-1">
                      {fieldErrors.pallet_number[0]}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Barcode
                  </label>
                  <input
                    data-testid="load-barcode"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="e.g. BC-2001"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Item name
                  </label>
                  <input
                    data-testid="load-item-name"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Hydraulic Pump"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    data-testid="load-quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Destination storage location
                  </label>
                  <select
                    data-testid="load-destination"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base md:text-sm bg-white"
                  >
                    {freeLocations.map((loc) => (
                      <option key={loc.code} value={loc.code}>
                        {loc.code} (Row {loc.row}, Col {loc.col})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="rounded-xl border border-[#E5E7EB] bg-slate-50 p-4 space-y-2 text-sm">
                <div className="font-semibold text-slate-900">
                  From A1 → {destination}
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pallet #</span>
                  <span className="font-mono font-medium">{palletNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Barcode</span>
                  <span className="font-mono">{barcode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Item</span>
                  <span>{itemName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Quantity</span>
                  <span className="font-semibold">{quantity}</span>
                </div>
              </div>
            )}
          </div>

          <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-2">
            {step > 1 ? (
              <button
                type="button"
                data-testid="load-back"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 min-h-[44px]"
              >
                Back
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button
                type="button"
                data-testid="load-next"
                onClick={handleNext}
                className="rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-5 py-2 text-sm hover:bg-amber-400 min-h-[44px]"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                data-testid="load-confirm"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-5 py-2 text-sm hover:bg-amber-400 disabled:opacity-50 min-h-[44px]"
              >
                {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm Load
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
