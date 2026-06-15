import { Category } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";

export function useCategories() {
  const { items: categories, loading, add, updateItem, deleteItem } = useFirebaseCollection<Category>("categories");

  const addCategory = (data: Omit<Category, "id">) => add(data);
  const updateCategory = (id: string, data: Partial<Category>) => updateItem(id, data);
  const deleteCategory = (id: string) => deleteItem(id);

  const expenseCategories = categories.filter((c) => c.type === "expense").sort((a, b) => a.displayOrder - b.displayOrder);
  const incomeCategories = categories.filter((c) => c.type === "income").sort((a, b) => a.displayOrder - b.displayOrder);

  const getCategoryById = (id: string) => categories.find((c) => c.id === id);
  const getCategoryName = (id: string) => getCategoryById(id)?.name ?? "Uncategorized";
  const getCategoryColor = (id: string) => getCategoryById(id)?.color ?? "#6b7280";

  return { categories, expenseCategories, incomeCategories, loading, addCategory, updateCategory, deleteCategory, getCategoryById, getCategoryName, getCategoryColor };
}
