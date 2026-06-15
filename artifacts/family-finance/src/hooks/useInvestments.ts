import { Investment } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";

export function useInvestments() {
  const { user } = useAuth();
  const { items: investments, loading, add, updateItem, deleteItem } = useFirebaseCollection<Investment>("investments");

  const addInvestment = (data: Omit<Investment, "id" | "ownerId" | "createdAt">) =>
    add({ ...data, ownerId: user?.uid ?? "", createdAt: Date.now() } as Omit<Investment, "id">);

  const updateInvestment = (id: string, data: Partial<Investment>) => updateItem(id, data);
  const deleteInvestment = (id: string) => deleteItem(id);

  const activeInvestments = investments.filter((i) => i.isActive);

  const totalCurrentValue = activeInvestments.reduce((sum, i) => sum + (i.currentValue ?? 0), 0);
  const totalInvested = activeInvestments.reduce((sum, i) => sum + (i.investedAmount ?? 0), 0);
  const totalGain = totalCurrentValue - totalInvested;
  const gainPercent = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  const allocationByType = activeInvestments.reduce((acc, inv) => {
    acc[inv.type] = (acc[inv.type] ?? 0) + inv.currentValue;
    return acc;
  }, {} as Record<string, number>);

  return {
    investments: activeInvestments,
    allInvestments: investments,
    loading,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    totalCurrentValue,
    totalInvested,
    totalGain,
    gainPercent,
    allocationByType,
  };
}
