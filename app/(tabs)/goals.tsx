import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/constants/format";
import { useFinanceStore } from "@/store/financeStore";

export default function GoalsScreen() {
  const goals = useFinanceStore((state) => state.savingsGoals);
  const saveSavingsGoal = useFinanceStore((state) => state.saveSavingsGoal);
  const deleteSavingsGoal = useFinanceStore((state) => state.deleteSavingsGoal);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");

  async function submit() {
    const parsedTarget = Number(targetAmount);
    const parsedCurrent = Number(currentAmount || 0);
    if (!name.trim() || !Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      Alert.alert("Goal required", "Enter a goal name and target greater than zero.");
      return;
    }

    await saveSavingsGoal({
      id: "",
      name: name.trim(),
      targetAmount: parsedTarget,
      currentAmount: Number.isFinite(parsedCurrent) ? parsedCurrent : 0,
      targetDate: null
    });
    setName("");
    setTargetAmount("");
    setCurrentAmount("");
  }

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-2xl font-bold text-ink">Savings Goals</Text>
      <Text className="mt-1 text-sm text-slate-600">Goal changes are saved locally first.</Text>
      <View className="mt-5">
        <SyncStatusBar />
      </View>

      <View className="rounded-lg border border-slate-200 bg-white p-4">
        <TextInput
          placeholder="Goal name"
          value={name}
          onChangeText={setName}
          className="h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <TextInput
          keyboardType="decimal-pad"
          placeholder="Target amount"
          value={targetAmount}
          onChangeText={setTargetAmount}
          className="mt-3 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <TextInput
          keyboardType="decimal-pad"
          placeholder="Saved so far"
          value={currentAmount}
          onChangeText={setCurrentAmount}
          className="mt-3 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <View className="mt-4">
          <Button label="Save goal" onPress={submit} />
        </View>
      </View>

      <Text className="mb-3 mt-6 text-lg font-semibold text-ink">Active goals</Text>
      {goals.map((goal) => {
        const percent = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
        return (
          <View key={goal.id} className="mb-3 rounded-lg border border-slate-200 bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-ink">{goal.name}</Text>
              <Text className="text-sm font-semibold text-slate-600">{percent.toFixed(0)}%</Text>
            </View>
            <View className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
              <View className="h-full bg-mint" style={{ width: `${percent}%` }} />
            </View>
            <Text className="mt-2 text-sm text-slate-600">
              {formatMoney(goal.currentAmount)} of {formatMoney(goal.targetAmount)}
            </Text>
            <View className="mt-3">
              <Button label="Delete" variant="secondary" onPress={() => void deleteSavingsGoal(goal.id)} />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
