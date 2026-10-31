/** Set by the staff gate (src/proxy.ts) on admin requests from visitors who haven't been through the secret entry address. */
export const ADMIN_HIDDEN_HEADER = "x-swt-admin-hidden";

/** Cookie set by the secret entry address (src/proxy.ts); signing out clears it. */
export const ADMIN_GATE_COOKIE = "swt_gate";
