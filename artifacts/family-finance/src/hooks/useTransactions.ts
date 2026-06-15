import { useState } from "react";
import { Transaction, TransactionType } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";
import { format, startOfMonth, endOfMonth, parseISO } from "date-fns";

export function useTransactions() {
  const { user } = useAuth();
  const { items: transactions, loading, add, updateItem, deleteItem } = useFirebaseCollection<Transaction>("transactions");
  const [filterType, setFilterType] = useState<TransactionType | "all">("all");
  const [filterMonth, setFilterMonth] = useState<string>(format(new Date(), "yyyy-MM"));

  const addTransaction = (data: Omit<Transaction, "id" | "ownerId" | "createdAt" | "updatedAt">) =>
    add({
      ...data,
      ownerId: user?.uid ?? "",
      source: data.source ?? "manual",
      tags: data.tags ?? [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Omit<Transaction, "id">);

  const updateTransaction = (id: string, data: Partial<Transaction>) =>
    updateItem(id, { ...data, updatedAt: Date.now() });

  const deleteTransaction = (id: string) => deleteItem(id);

  const getMonthTransactions = (yearMonth: string) => {
    return transactions.filter((t) => t.date.startsWith(yearMonth));
  };

  const currentMonthTransactions = getMonthTransactions(filterMonth);

  const monthlyIncome = currentMonthTransactions
    .filter((t) => t.type === "income" || t.type === "dividend")
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpenses = currentMonthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const filtered = transactions
    .filter((t) => filterType === "all" || t.type === filterType)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    transactions: filtered,
    allTransactions: transactions,
    loading,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    filterType,
    setFilterType,
    filterMonth,
    setFilterMonth,
    monthlyIncome,
    monthlyExpenses,
    getMonthTransactions,
  };
}
