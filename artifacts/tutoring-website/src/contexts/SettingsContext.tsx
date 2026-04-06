import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";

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
  currencySymbol: "د.ك",
  formatCurrency: (amount) => `${amount.toFixed(2)} د.ك`,
});

export function usePlatformSettings() {
  return useContext(SettingsContext);
}

export function PlatformSettingsProvider({ children }: { children: ReactNode }) {
  const [currencyCode, setCurrencyCode] = useState("KWD");

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        if (data?.currency) setCurrencyCode(data.currency);
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const currencySymbol = CURRENCY_SYMBOLS[currencyCode] ?? currencyCode;

  const formatCurrency = useCallback(
    (amount: number) => `${amount.toFixed(2)} ${CURRENCY_SYMBOLS[currencyCode] ?? currencyCode}`,
    [currencyCode]
  );

  return (
    <SettingsContext.Provider value={{ currencySymbol, formatCurrency }}>
      {children}
    </SettingsContext.Provider>
  );
}
