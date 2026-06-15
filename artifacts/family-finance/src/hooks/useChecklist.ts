import { ChecklistItem, ChecklistPeriod } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";
import { format, getISOWeek, getYear } from "date-fns";

export function useChecklist() {
  const { user } = useAuth();
  const { items, loading, add, updateItem, deleteItem } = useFirebaseCollection<ChecklistItem>("checklist");

  const getCurrentPeriodKey = (period: ChecklistPeriod): string => {
    const now = new Date();
    if (period === "weekly") return `${getYear(now)}-W${String(getISOWeek(now)).padStart(2, "0")}`;
    if (period === "monthly") return format(now, "yyyy-MM");
    return String(getYear(now));
  };

  const addItem = (data: Omit<ChecklistItem, "id" | "createdBy" | "createdAt" | "isCompleted" | "completedAt" | "completedBy">) =>
    add({
      ...data,
      createdBy: user?.uid ?? "",
      createdAt: Date.now(),
      isCompleted: false,
    } as Omit<ChecklistItem, "id">);

  const updateItem2 = (id: string, data: Partial<ChecklistItem>) => updateItem(id, data);
  const deleteItem2 = (id: string) => deleteItem(id);

  const completeItem = (id: string) =>
    updateItem(id, {
      isCompleted: true,
      completedAt: Date.now(),
      completedBy: user?.uid ?? "",
    });

  const uncompleteItem = (id: string) =>
    updateItem(id, { isCompleted: false, completedAt: undefined, completedBy: undefined });

  const getItemsForPeriod = (period: ChecklistPeriod) => {
    const key = getCurrentPeriodKey(period);
    return items.filter((i) => i.period === period && i.periodKey === key);
  };

  return {
    items,
    loading,
    addItem,
    updateItem: updateItem2,
    deleteItem: deleteItem2,
    completeItem,
    uncompleteItem,
    getItemsForPeriod,
    getCurrentPeriodKey,
  };
}
