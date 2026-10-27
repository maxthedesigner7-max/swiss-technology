"use client";

import { createContext, useContext } from "react";
import { dictionaries, en, type Copy, type Locale } from "@/i18n/copy";

const CopyContext = createContext<Copy>(en as unknown as Copy);

/** Wraps a subtree in a language. English is the default everywhere. */
export function CopyProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <CopyContext.Provider value={dictionary(locale)}>{children}</CopyContext.Provider>;
}

/** The copy for the current language. Falls back to English. */
export function useCopy(): Copy {
  return useContext(CopyContext);
}

export function dictionary(locale: Locale): Copy {
  return dictionaries[locale] as unknown as Copy;
}
