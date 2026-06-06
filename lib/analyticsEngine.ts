import type { AnalyticsSummary, FinanceSnapshot } from "@/types/finance";

export function calculateAnalytics(snapshot: FinanceSnapshot): AnalyticsSummary {
  const income = snapshot.transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const expenses = snapshot.transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const categorySpend = snapshot.categories
    .filter((category) => category.type === "expense")
    .map((category) => {
      const amount = snapshot.transactions
        .filter((transaction) => transaction.type === "expense" && transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      return {
        categoryId: category.id,
        name: category.name,
        amount,
        color: category.color
      };
    })
    .filter((item) => item.amount > 0)
    .sort((first, second) => second.amount - first.amount);

  const budgetUsage = snapshot.budgets.map((budget) => {
    const spent = snapshot.transactions
      .filter((transaction) => {
        const occurredAt = new Date(transaction.occurredAt).getTime();
        const startsAt = new Date(budget.startsAt).getTime();
        const endsAt = budget.endsAt ? new Date(budget.endsAt).getTime() : Number.POSITIVE_INFINITY;
        return (
          transaction.type === "expense" &&
          (!budget.categoryId || transaction.categoryId === budget.categoryId) &&
          occurredAt >= startsAt &&
          occurredAt <= endsAt
        );
      })
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      budgetId: budget.id,
      name: budget.name,
      spent,
      limitAmount: budget.limitAmount,
      percentUsed: budget.limitAmount > 0 ? Math.min(100, (spent / budget.limitAmount) * 100) : 0
    };
  });

  const totalSavingsTarget = snapshot.savingsGoals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const totalSavingsCurrent = snapshot.savingsGoals.reduce((sum, goal) => sum + goal.currentAmount, 0);

  return {
    income,
    expenses,
    balance: income - expenses,
    savingsProgress: totalSavingsTarget > 0 ? Math.min(100, (totalSavingsCurrent / totalSavingsTarget) * 100) : 0,
    budgetUsage,
    categorySpend
  };
}
