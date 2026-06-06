import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/constants/format";
import { useAnalyticsData } from "@/hooks/useAnalyticsData";
import { useFinanceStore } from "@/store/financeStore";

export default function BudgetsScreen() {
  const saveBudget = useFinanceStore((state) => state.saveBudget);
  const deleteBudget = useFinanceStore((state) => state.deleteBudget);
  const analytics = useAnalyticsData();
  const [name, setName] = useState("");
  const [limitAmount, setLimitAmount] = useState("");

  async function submit() {
    const parsedLimit = Number(limitAmount);
    if (!name.trim() || !Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      Alert.alert("Budget required", "Enter a budget name and limit greater than zero.");
      return;
    }

    await saveBudget({
      id: "",
      categoryId: null,
      name: name.trim(),
      limitAmount: parsedLimit,
      period: "monthly",
      startsAt: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
      endsAt: null
    });
    setName("");
    setLimitAmount("");
  }

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-2xl font-bold text-ink">Budgets</Text>
      <Text className="mt-1 text-sm text-slate-600">Track spending caps from local data.</Text>
      <View className="mt-5">
        <SyncStatusBar />
      </View>

      <View className="rounded-lg border border-slate-200 bg-white p-4">
        <TextInput
          placeholder="Budget name"
          value={name}
          onChangeText={setName}
          className="h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <TextInput
          keyboardType="decimal-pad"
          placeholder="Monthly limit"
          value={limitAmount}
          onChangeText={setLimitAmount}
          className="mt-3 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <View className="mt-4">
          <Button label="Save budget" onPress={submit} />
        </View>
      </View>

      <Text className="mb-3 mt-6 text-lg font-semibold text-ink">Budget usage</Text>
      {analytics.budgetUsage.map((budget) => (
        <View key={budget.budgetId} className="mb-3 rounded-lg border border-slate-200 bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-ink">{budget.name}</Text>
            <Text className="text-sm font-semibold text-slate-600">{budget.percentUsed.toFixed(0)}%</Text>
          </View>
          <View className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
            <View className="h-full bg-coral" style={{ width: `${budget.percentUsed}%` }} />
          </View>
          <Text className="mt-2 text-sm text-slate-600">
            {formatMoney(budget.spent)} of {formatMoney(budget.limitAmount)}
          </Text>
          <View className="mt-3">
            <Button label="Delete" variant="secondary" onPress={() => void deleteBudget(budget.budgetId)} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
