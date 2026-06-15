import { useMemo } from "react";
import { format } from "date-fns";
import { useAccounts } from "./useAccounts";
import { useTransactions } from "./useTransactions";
import { useInvestments } from "./useInvestments";
import { useInsurance } from "./useInsurance";
import { FinancialSummary } from "@/types";

export function useFinancialSummary(): { summary: FinancialSummary; loading: boolean } {
  const { accounts, loading: aLoading } = useAccounts();
  const { allTransactions, loading: tLoading } = useTransactions();
  const { investments, loading: iLoading } = useInvestments();
  const { policies, loading: insLoading } = useInsurance();

  const loading = aLoading || tLoading || iLoading || insLoading;

  const summary = useMemo<FinancialSummary>(() => {
    const currentMonth = format(new Date(), "yyyy-MM");

    const cashAndDeposits = accounts
      .filter((a) => a.isActive && ["checking", "savings", "isa", "cash", "money-market"].includes(a.accountType))
      .reduce((sum, a) => sum + (a.currentBalance ?? 0), 0);

    const totalInvestmentValue = investments.reduce((sum, i) => sum + (i.currentValue ?? 0), 0);
    const totalAssets = cashAndDeposits + totalInvestmentValue;
    const totalLiabilities = 0;
    const netWorth = totalAssets - totalLiabilities;

    const monthTx = allTransactions.filter((t) => t.date.startsWith(currentMonth));
    const currentMonthIncome = monthTx
      .filter((t) => t.type === "income" || t.type === "dividend")
      .reduce((sum, t) => sum + t.amount, 0);
    const currentMonthExpenses = monthTx
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);
    const currentMonthSavings = currentMonthIncome - currentMonthExpenses;
    const savingsRate = currentMonthIncome > 0 ? (currentMonthSavings / currentMonthIncome) * 100 : 0;

    const totalMonthlyInsurance = policies.reduce((sum, p) => sum + (p.monthlyPremium ?? 0), 0);

    return {
      totalAssets,
      totalLiabilities,
      netWorth,
      currentMonthIncome,
      currentMonthExpenses,
      currentMonthSavings,
      savingsRate,
      totalInvestmentValue,
      totalMonthlyInsurance,
      cashAndDeposits,
    };
  }, [accounts, allTransactions, investments, policies]);

  return { summary, loading };
}
