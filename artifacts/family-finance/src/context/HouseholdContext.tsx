import { createContext, useContext, useEffect, useState } from "react";
import { ref, onValue, get, set, push, serverTimestamp } from "firebase/database";
import { db } from "@/lib/firebase/config";
import { useAuth } from "./AuthContext";
import { HouseholdProfile, Member, UserRole, AppConfig } from "@/types";

interface HouseholdContextValue {
  householdId: string | null;
  household: HouseholdProfile | null;
  members: Member[];
  currentMember: Member | null;
  role: UserRole | null;
  loading: boolean;
  createHousehold: (name: string, currency: string) => Promise<string>;
}

const HouseholdContext = createContext<HouseholdContextValue | null>(null);

const DEFAULT_CATEGORIES = [
  { name: "Salary", type: "income", color: "#22c55e", icon: "briefcase", isSystem: true, displayOrder: 0 },
  { name: "Bonus", type: "income", color: "#10b981", icon: "gift", isSystem: true, displayOrder: 1 },
  { name: "Dividend", type: "income", color: "#6366f1", icon: "trending-up", isSystem: true, displayOrder: 2 },
  { name: "Other Income", type: "income", color: "#8b5cf6", icon: "plus-circle", isSystem: true, displayOrder: 3 },
  { name: "Food & Dining", type: "expense", color: "#f59e0b", icon: "utensils", isSystem: true, displayOrder: 10 },
  { name: "Transport", type: "expense", color: "#3b82f6", icon: "car", isSystem: true, displayOrder: 11 },
  { name: "Housing", type: "expense", color: "#6b7280", icon: "home", isSystem: true, displayOrder: 12 },
  { name: "Utilities", type: "expense", color: "#06b6d4", icon: "zap", isSystem: true, displayOrder: 13 },
  { name: "Entertainment", type: "expense", color: "#ec4899", icon: "film", isSystem: true, displayOrder: 14 },
  { name: "Healthcare", type: "expense", color: "#ef4444", icon: "heart", isSystem: true, displayOrder: 15 },
  { name: "Shopping", type: "expense", color: "#f97316", icon: "shopping-bag", isSystem: true, displayOrder: 16 },
  { name: "Education", type: "expense", color: "#7c3aed", icon: "book-open", isSystem: true, displayOrder: 17 },
  { name: "Insurance", type: "expense", color: "#0891b2", icon: "shield", isSystem: true, displayOrder: 18 },
  { name: "Savings", type: "expense", color: "#059669", icon: "piggy-bank", isSystem: true, displayOrder: 19 },
];

const DEFAULT_WIDGETS = [
  { widgetId: "financial-summary", visible: true, order: 0 },
  { widgetId: "account-overview", visible: true, order: 1 },
  { widgetId: "net-worth-chart", visible: true, order: 2 },
  { widgetId: "expense-chart", visible: true, order: 3 },
  { widgetId: "investment-summary", visible: true, order: 4 },
  { widgetId: "card-performance", visible: true, order: 5 },
  { widgetId: "budget-overview", visible: true, order: 6 },
  { widgetId: "goal-progress", visible: true, order: 7 },
  { widgetId: "recent-transactions", visible: true, order: 8 },
  { widgetId: "insurance-summary", visible: true, order: 9 },
  { widgetId: "checklist-widget", visible: true, order: 10 },
  { widgetId: "announcement-widget", visible: true, order: 11 },
];

const DEFAULT_MENU_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "layout-dashboard", path: "/dashboard", visible: true, order: 0, group: "FINANCE" },
  { id: "accounts", label: "Accounts", icon: "wallet", path: "/accounts", visible: true, order: 1, group: "FINANCE" },
  { id: "transactions", label: "Transactions", icon: "arrow-left-right", path: "/transactions", visible: true, order: 2, group: "FINANCE" },
  { id: "budgets", label: "Budgets", icon: "pie-chart", path: "/budgets", visible: true, order: 3, group: "FINANCE" },
  { id: "investments", label: "Investments", icon: "trending-up", path: "/investments", visible: true, order: 4, requiredModule: "investments", group: "GROW" },
  { id: "goals", label: "Goals", icon: "target", path: "/goals", visible: true, order: 5, requiredModule: "goals", group: "GROW" },
  { id: "insurance", label: "Insurance", icon: "shield", path: "/insurance", visible: true, order: 6, requiredModule: "insurance", group: "PROTECT" },
  { id: "cards", label: "Cards", icon: "credit-card", path: "/cards", visible: true, order: 7, requiredModule: "cards", group: "PROTECT" },
  { id: "checklist", label: "Checklist", icon: "check-square", path: "/checklist", visible: true, order: 8, requiredModule: "checklist", group: "FAMILY" },
  { id: "announcements", label: "Announcements", icon: "megaphone", path: "/announcements", visible: true, order: 9, requiredModule: "announcements", group: "FAMILY" },
  { id: "members", label: "Members", icon: "users", path: "/members", visible: true, order: 10, group: "FAMILY" },
  { id: "settings", label: "Settings", icon: "settings", path: "/settings", visible: true, order: 11, group: "SYSTEM" },
];

const DEFAULT_CONFIG: AppConfig = {
  site: { siteName: "Family Finance" },
  theme: { mode: "light", primaryColor: "#1e3a5f" },
  operatingMode: "standard",
  beginnerMode: false,
  modules: {
    investments: { enabled: true },
    insurance: { enabled: true },
    cards: { enabled: true },
    budgeting: { enabled: true },
    goals: { enabled: true },
    checklist: { enabled: true },
    announcements: { enabled: true },
    reports: { enabled: true },
  },
  dashboard: { widgets: DEFAULT_WIDGETS },
  menu: { items: DEFAULT_MENU_ITEMS },
};

export function HouseholdProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [household, setHousehold] = useState<HouseholdProfile | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setHouseholdId(null);
      setHousehold(null);
      setMembers([]);
      setLoading(false);
      return;
    }

    const householdsRef = ref(db, "households");
    const unsubscribe = onValue(householdsRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setLoading(false);
        return;
      }
      let found = false;
      for (const [hid, hdata] of Object.entries(data as Record<string, unknown>)) {
        const h = hdata as Record<string, unknown>;
        const membersData = h.members as Record<string, Member> | undefined;
        if (membersData && membersData[user.uid]) {
          setHouseholdId(hid);
          setHousehold({ householdId: hid, ...(h.profile as object) } as HouseholdProfile);
          setMembers(Object.values(membersData));
          found = true;
          break;
        }
      }
      if (!found) {
        setHouseholdId(null);
        setHousehold(null);
        setMembers([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const currentMember = members.find((m) => m.uid === user?.uid) ?? null;
  const role = currentMember?.role ?? null;

  const createHousehold = async (name: string, currency: string): Promise<string> => {
    if (!user) throw new Error("Not authenticated");
    const householdsRef = ref(db, "households");
    const newRef = push(householdsRef);
    const hid = newRef.key!;

    const ownerMember: Member = {
      uid: user.uid,
      email: user.email ?? "",
      displayName: user.displayName ?? user.email ?? "Owner",
      photoURL: user.photoURL ?? "",
      role: "owner",
      joinedAt: Date.now(),
      isActive: true,
    };

    await set(newRef, {
      profile: {
        householdName: name,
        createdAt: Date.now(),
        ownerId: user.uid,
        currency,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: navigator.language,
      },
      config: DEFAULT_CONFIG,
      members: { [user.uid]: ownerMember },
    });

    const categoriesRef = ref(db, `households/${hid}/categories`);
    for (const cat of DEFAULT_CATEGORIES) {
      const catRef = push(categoriesRef);
      await set(catRef, { id: catRef.key, ...cat });
    }

    return hid;
  };

  return (
    <HouseholdContext.Provider value={{ householdId, household, members, currentMember, role, loading, createHousehold }}>
      {children}
    </HouseholdContext.Provider>
  );
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error("useHousehold must be used within HouseholdProvider");
  return ctx;
}
