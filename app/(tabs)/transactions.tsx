import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { Button } from "@/components/ui/Button";
import { formatMoney, formatShortDate } from "@/constants/format";
import { useFinanceStore } from "@/store/financeStore";
import type { TransactionType } from "@/types/finance";

export default function TransactionsScreen() {
  const categories = useFinanceStore((state) => state.categories);
  const transactions = useFinanceStore((state) => state.transactions);
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const filteredCategories = categories.filter((category) => category.type === type);

  async function submit() {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Invalid amount", "Enter an amount greater than zero.");
      return;
    }

    await addTransaction({
      type,
      amount: parsedAmount,
      note: note.trim() || null,
      categoryId,
      occurredAt: new Date().toISOString()
    });
    setAmount("");
    setNote("");
  }

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-2xl font-bold text-ink">Transactions</Text>
      <Text className="mt-1 text-sm text-slate-600">Create income and expenses instantly, even offline.</Text>
      <View className="mt-5">
        <SyncStatusBar />
      </View>

      <View className="rounded-lg border border-slate-200 bg-white p-4">
        <View className="flex-row rounded-lg bg-slate-100 p-1">
          {(["expense", "income"] as TransactionType[]).map((item) => (
            <Pressable
              key={item}
              onPress={() => {
                setType(item);
                setCategoryId(null);
              }}
              className={`flex-1 rounded-md py-3 ${type === item ? "bg-white" : ""}`}
            >
              <Text className="text-center text-sm font-semibold capitalize text-ink">{item}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          keyboardType="decimal-pad"
          placeholder="Amount"
          value={amount}
          onChangeText={setAmount}
          className="mt-4 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <TextInput
          placeholder="Note"
          value={note}
          onChangeText={setNote}
          className="mt-3 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4">
          {filteredCategories.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => setCategoryId(category.id)}
              className={`mr-2 rounded-full border px-4 py-2 ${categoryId === category.id ? "border-ink bg-ink" : "border-slate-300 bg-white"}`}
            >
              <Text className={categoryId === category.id ? "text-sm font-semibold text-white" : "text-sm font-semibold text-ink"}>
                {category.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="mt-4">
          <Button label="Save locally" onPress={submit} />
        </View>
      </View>

      <Text className="mb-3 mt-6 text-lg font-semibold text-ink">History</Text>
      {transactions.map((transaction) => (
        <Pressable
          key={transaction.id}
          onLongPress={() => void deleteTransaction(transaction.id)}
          className="mb-2 flex-row items-center justify-between rounded-lg border border-slate-200 bg-white p-4"
        >
          <View>
            <Text className="font-semibold text-ink">{transaction.note || transaction.type}</Text>
            <Text className="text-xs text-slate-500">{formatShortDate(transaction.occurredAt)} · {transaction.syncStatus}</Text>
          </View>
          <Text className={transaction.type === "income" ? "font-bold text-mint" : "font-bold text-coral"}>
            {transaction.type === "income" ? "+" : "-"}{formatMoney(transaction.amount)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
