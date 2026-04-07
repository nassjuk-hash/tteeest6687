import { createContext, useContext, useCallback, ReactNode } from "react";

const CURRENCY_SYMBOLS: Record<string, string> = {
  SAR: "ر.س",
  AED: "د.إ",
  USD: "$",
  EUR: "€",
  GBP: "£",
  KWD: "د.ك",
  QAR: "ر.ق",
  BHD: "د.ب",
};

interface SettingsContextValue {
  currencySymbol: string;
  formatCurrency: (amount: number) => string;
}

const SettingsContext = createContext<SettingsContextValue>({
  currencySymbol: "$",
  formatCurrency: (amount) => `$${amount.toFixed(2)}`,
});

export function usePlatformSettings() {
  return useContext(SettingsContext);
}

export function PlatformSettingsProvider({ children }: { children: ReactNode }) {
  const currencyCode = "USD";

  const currencySymbol = CURRENCY_SYMBOLS[currencyCode] ?? "$";

  const formatCurrency = useCallback(
    (amount: number) => `$${amount.toFixed(2)}`,
    []
  );

  return (
    <SettingsContext.Provider value={{ currencySymbol, formatCurrency }}>
      {children}
    </SettingsContext.Provider>
  );
}
