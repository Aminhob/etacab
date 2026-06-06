import { useMemo } from "react";

import { calculateAnalytics } from "@/lib/analyticsEngine";
import { useFinanceStore } from "@/store/financeStore";

export function useAnalyticsData() {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const budgets = useFinanceStore((state) => state.budgets);
  const savingsGoals = useFinanceStore((state) => state.savingsGoals);

  return useMemo(
    () => calculateAnalytics({ transactions, categories, budgets, savingsGoals }),
    [budgets, categories, savingsGoals, transactions]
  );
}
