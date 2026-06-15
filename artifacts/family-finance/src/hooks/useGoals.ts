import { Goal } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";

export function useGoals() {
  const { items: goals, loading, add, updateItem, deleteItem } = useFirebaseCollection<Goal>("goals");

  const addGoal = (data: Omit<Goal, "id">) => add(data);
  const updateGoal = (id: string, data: Partial<Goal>) => updateItem(id, data);
  const deleteGoal = (id: string) => deleteItem(id);

  const updateGoalProgress = (id: string, currentAmount: number) =>
    updateItem(id, { currentAmount });

  const activeGoals = goals.filter((g) => g.isActive).sort((a, b) => a.priority - b.priority);

  return { goals: activeGoals, allGoals: goals, loading, addGoal, updateGoal, deleteGoal, updateGoalProgress };
}
