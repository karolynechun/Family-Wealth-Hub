import { createContext, useContext, useEffect, useState } from "react";
import { ref, onValue, set, update } from "firebase/database";
import { db } from "@/lib/firebase/config";
import { useHousehold } from "./HouseholdContext";
import { AppConfig, OperatingMode } from "@/types";

interface AppConfigContextValue {
  config: AppConfig | null;
  loading: boolean;
  isModuleEnabled: (moduleName: keyof AppConfig["modules"]) => boolean;
  updateConfig: (path: string, value: unknown) => Promise<void>;
  operatingMode: OperatingMode;
  beginnerMode: boolean;
}

const AppConfigContext = createContext<AppConfigContextValue | null>(null);

export function AppConfigProvider({ children }: { children: React.ReactNode }) {
  const { householdId } = useHousehold();
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!householdId) {
      setConfig(null);
      setLoading(false);
      return;
    }

    const configRef = ref(db, `households/${householdId}/config`);
    const unsubscribe = onValue(configRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setConfig(data as AppConfig);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [householdId]);

  useEffect(() => {
    if (!config) return;
    const mode = config.theme?.mode ?? "light";
    const root = document.documentElement;
    if (mode === "dark") root.classList.add("dark");
    else if (mode === "light") root.classList.remove("dark");
    else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (prefersDark) root.classList.add("dark");
      else root.classList.remove("dark");
    }
    const siteName = config.site?.siteName;
    if (siteName) document.title = siteName;
  }, [config]);

  const isModuleEnabled = (moduleName: keyof AppConfig["modules"]): boolean => {
    return config?.modules?.[moduleName]?.enabled ?? true;
  };

  const updateConfig = async (path: string, value: unknown) => {
    if (!householdId) return;
    const parts = path.split(".");
    const fullPath = `households/${householdId}/config/${parts.join("/")}`;
    await set(ref(db, fullPath), value);
  };

  return (
    <AppConfigContext.Provider value={{
      config,
      loading,
      isModuleEnabled,
      updateConfig,
      operatingMode: config?.operatingMode ?? "standard",
      beginnerMode: config?.beginnerMode ?? false,
    }}>
      {children}
    </AppConfigContext.Provider>
  );
}

export function useAppConfig() {
  const ctx = useContext(AppConfigContext);
  if (!ctx) throw new Error("useAppConfig must be used within AppConfigProvider");
  return ctx;
}
