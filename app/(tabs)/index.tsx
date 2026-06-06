import { ScrollView, Text, View } from "react-native";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { MetricCard } from "@/components/ui/MetricCard";
import { formatMoney, formatShortDate } from "@/constants/format";
import { useAnalyticsData } from "@/hooks/useAnalyticsData";
import { useFinanceStore } from "@/store/financeStore";

export default function DashboardScreen() {
  const analytics = useAnalyticsData();
  const transactions = useFinanceStore((state) => state.transactions.slice(0, 5));
  const goals = useFinanceStore((state) => state.savingsGoals);

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-3xl font-bold text-ink">eTacab</Text>
      <Text className="mt-1 text-sm text-slate-600">Local-first personal finance</Text>

      <View className="mt-6">
        <SyncStatusBar />
      </View>

      <View className="gap-3">
        <MetricCard label="Balance" value={formatMoney(analytics.balance)} />
        <View className="flex-row gap-3">
          <MetricCard label="Income" value={formatMoney(analytics.income)} tone="income" />
          <MetricCard label="Expenses" value={formatMoney(analytics.expenses)} tone="expense" />
        </View>
      </View>

      <View className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Savings progress</Text>
        <View className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
          <View className="h-full bg-mint" style={{ width: `${analytics.savingsProgress}%` }} />
        </View>
        <Text className="mt-2 text-sm text-slate-600">{analytics.savingsProgress.toFixed(0)}% across {goals.length} goals</Text>
      </View>

      <View className="mt-6">
        <Text className="mb-3 text-lg font-semibold text-ink">Recent activity</Text>
        {transactions.length === 0 ? (
          <View className="rounded-lg border border-dashed border-slate-300 bg-white p-5">
            <Text className="text-sm text-slate-600">Add income or expenses from the Transactions tab. Everything works offline.</Text>
          </View>
        ) : (
          transactions.map((transaction) => (
            <View key={transaction.id} className="mb-2 flex-row items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
              <View>
                <Text className="font-semibold text-ink">{transaction.note || transaction.type}</Text>
                <Text className="text-xs text-slate-500">{formatShortDate(transaction.occurredAt)}</Text>
              </View>
              <Text className={transaction.type === "income" ? "font-bold text-mint" : "font-bold text-coral"}>
                {transaction.type === "income" ? "+" : "-"}{formatMoney(transaction.amount)}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
