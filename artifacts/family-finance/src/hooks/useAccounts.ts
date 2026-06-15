import { Account } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";

export function useAccounts() {
  const { user } = useAuth();
  const { items: accounts, loading, add, updateItem, deleteItem } = useFirebaseCollection<Account>("accounts");

  const addAccount = (data: Omit<Account, "id" | "ownerId" | "createdAt" | "updatedAt">) =>
    add({
      ...data,
      ownerId: user?.uid ?? "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Omit<Account, "id">);

  const updateAccount = (id: string, data: Partial<Account>) =>
    updateItem(id, { ...data, updatedAt: Date.now() });

  const deleteAccount = (id: string) => deleteItem(id);

  const totalBalance = accounts
    .filter((a) => a.isActive)
    .reduce((sum, a) => sum + (a.currentBalance ?? 0), 0);

  return { accounts, loading, addAccount, updateAccount, deleteAccount, totalBalance };
}
