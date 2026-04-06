import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";

export interface PlatformSettings {
  currency: string;
  primaryColor: string;
  platformName: string;
  commissionRate: string;
  minWithdrawal: string;
  emailNotifications: string;
  pushNotifications: string;
  paymentProvider: string;
  stripePublicKey: string;
  stripeSecretKey: string;
  stripeTestMode: string;
  adminAvatar: string;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  currency: "KWD",
  primaryColor: "262 83% 58%",
  platformName: "منصة التدريس",
  commissionRate: "20",
  minWithdrawal: "100",
  emailNotifications: "true",
  pushNotifications: "true",
  paymentProvider: "stripe",
  stripePublicKey: "",
  stripeSecretKey: "",
  stripeTestMode: "true",
  adminAvatar: "",
};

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
  settings: PlatformSettings;
  currencySymbol: string;
  formatCurrency: (amount: number) => string;
  refetch: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  currencySymbol: "د.ك",
  formatCurrency: (amount) => `${amount.toFixed(2)} د.ك`,
  refetch: async () => {},
});

export function useSettings() {
  return useContext(SettingsContext);
}

function applyPrimaryColor(color: string) {
  document.documentElement.style.setProperty("--primary", color);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);

  const fetchSettings = useCallback(async () => {
    try {
      const baseUrl = (import.meta.env.BASE_URL || "").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        const merged = { ...DEFAULT_SETTINGS, ...data };
        setSettings(merged);
        applyPrimaryColor(merged.primaryColor);
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const currencySymbol = CURRENCY_SYMBOLS[settings.currency] || settings.currency;

  const formatCurrency = useCallback(
    (amount: number) => {
      const symbol = CURRENCY_SYMBOLS[settings.currency] || settings.currency;
      return `${amount.toFixed(2)} ${symbol}`;
    },
    [settings.currency]
  );

  return (
    <SettingsContext.Provider value={{ settings, currencySymbol, formatCurrency, refetch: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}
