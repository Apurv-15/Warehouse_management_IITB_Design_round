const ERROR_MAP: Record<string, string> = {
  INVALID_CREDENTIALS: "Incorrect username or password.",
  RATE_LIMITED: "Too many attempts. Wait a minute and try again.",
  VALIDATION_ERROR: "Please check the highlighted fields.",
  DUPLICATE_PALLET: "A pallet with this number or barcode already exists.",
  LOCATION_OCCUPIED: "This location was just taken. Pick another location.",
  LOCATION_EMPTY: "This slot is already empty.",
  TRANSFER_POINT: "A1 is the transfer point and cannot hold stock.",
  LAST_ADMIN: "Cannot remove or demote the last active admin.",
  SELF_DEACTIVATE: "You cannot deactivate your own account.",
  FORBIDDEN: "You don't have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
};

export function getFriendlyErrorMessage(code: string, fallback: string): string {
  return ERROR_MAP[code] || fallback || "Something went wrong. Please try again.";
}
