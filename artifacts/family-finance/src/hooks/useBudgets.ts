import { Budget } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";

export function useBudgets() {
  const { items: budgets, loading, add, updateItem, deleteItem } = useFirebaseCollection<Budget>("budgets");

  const addBudget = (data: Omit<Budget, "id">) => add(data);
  const updateBudget = (id: string, data: Partial<Budget>) => updateItem(id, data);
  const deleteBudget = (id: string) => deleteItem(id);

  const getCurrentMonthBudgets = (year: number, month: number) =>
    budgets.filter((b) => {
      if (b.period === "monthly") return b.year === year && b.month === month;
      if (b.period === "annually") return b.year === year;
      return b.year === year;
    });

  return { budgets, loading, addBudget, updateBudget, deleteBudget, getCurrentMonthBudgets };
}
