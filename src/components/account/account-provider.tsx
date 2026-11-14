"use client";

import { createContext, useContext, useEffect } from "react";
import { syncWishlist } from "@/lib/actions/account";
import { readWishlist, replaceWishlist } from "@/lib/use-wishlist";

export type AccountSummary = { id: string; firstName: string } | null;

const AccountContext = createContext<AccountSummary>(null);

/** The signed-in shopper (or null) for client components: header, wishlist, checkout. */
export function useAccount(): AccountSummary {
  return useContext(AccountContext);
}

// Which account the wishlist in this browser belongs to.
const OWNER_KEY = "swt_wishlist_owner";

function readOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(id: string | null) {
  try {
    if (id) window.localStorage.setItem(OWNER_KEY, id);
    else window.localStorage.removeItem(OWNER_KEY);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Keeps the browser's wishlist in step with the account:
 *  - signed in, first time on this browser: hearts saved as a guest are added
 *    to the account, then the account's list is shown;
 *  - signed in again later: the account's list (from any device) wins;
 *  - signed out: an account's list is removed from this browser, so the next
 *    person on a shared computer doesn't see it.
 */
function WishlistSync({ account }: { account: AccountSummary }) {
  const accountId = account?.id ?? null;
  useEffect(() => {
    const owner = readOwner();
    if (!accountId) {
      if (owner) {
        writeOwner(null);
        replaceWishlist([]);
      }
      return;
    }
    let cancelled = false;
    const merge = owner === null;
    syncWishlist(merge ? readWishlist() : [], merge)
      .then((slugs) => {
        if (cancelled || !slugs) return;
        writeOwner(accountId);
        replaceWishlist(slugs);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [accountId]);
  return null;
}

export function AccountProvider({ account, children }: { account: AccountSummary; children: React.ReactNode }) {
  return (
    <AccountContext.Provider value={account}>
      <WishlistSync account={account} />
      {children}
    </AccountContext.Provider>
  );
}
