import { ScrollView, Text, View } from "react-native";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { formatMoney } from "@/constants/format";
import { useAnalyticsData } from "@/hooks/useAnalyticsData";

export default function ReportsScreen() {
  const analytics = useAnalyticsData();

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-2xl font-bold text-ink">Reports</Text>
      <Text className="mt-1 text-sm text-slate-600">Analytics are calculated from the local database.</Text>
      <View className="mt-5">
        <SyncStatusBar />
      </View>

      <View className="rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Category spending</Text>
        {analytics.categorySpend.length === 0 ? (
          <Text className="mt-3 text-sm text-slate-600">No expenses recorded yet.</Text>
        ) : (
          analytics.categorySpend.map((item) => (
            <View key={item.categoryId} className="mt-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-ink">{item.name}</Text>
                <Text className="text-sm font-semibold text-slate-600">{formatMoney(item.amount)}</Text>
              </View>
              <View className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200">
                <View
                  className="h-full"
                  style={{
                    width: `${analytics.expenses > 0 ? Math.min(100, (item.amount / analytics.expenses) * 100) : 0}%`,
                    backgroundColor: item.color
                  }}
                />
              </View>
            </View>
          ))
        )}
      </View>

      <View className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Cash flow</Text>
        <Text className="mt-3 text-sm text-slate-600">Income</Text>
        <Text className="text-xl font-bold text-mint">{formatMoney(analytics.income)}</Text>
        <Text className="mt-3 text-sm text-slate-600">Expenses</Text>
        <Text className="text-xl font-bold text-coral">{formatMoney(analytics.expenses)}</Text>
        <Text className="mt-3 text-sm text-slate-600">Net balance</Text>
        <Text className="text-xl font-bold text-ink">{formatMoney(analytics.balance)}</Text>
      </View>
    </ScrollView>
  );
}
