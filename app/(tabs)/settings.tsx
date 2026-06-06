import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { useState } from "react";

import { SyncStatusBar } from "@/components/SyncStatusBar";
import { Button } from "@/components/ui/Button";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useFinanceStore } from "@/store/financeStore";

export default function SettingsScreen() {
  const sync = useFinanceStore((state) => state.sync);
  const syncNow = useFinanceStore((state) => state.syncNow);
  const categories = useFinanceStore((state) => state.categories);
  const saveCategory = useFinanceStore((state) => state.saveCategory);
  const deleteCategory = useFinanceStore((state) => state.deleteCategory);
  const user = useAuthStore((state) => state.user);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const signOut = useAuthStore((state) => state.signOut);
  const authError = useAuthStore((state) => state.error);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryType, setCategoryType] = useState<"income" | "expense">("expense");

  async function authenticate(mode: "sign-in" | "sign-up") {
    if (!email.trim() || password.length < 6) {
      Alert.alert("Credentials required", "Enter an email and a password with at least 6 characters.");
      return;
    }
    if (mode === "sign-in") {
      await signIn(email.trim(), password);
    } else {
      await signUp(email.trim(), password);
    }
  }

  async function addCategory() {
    if (!categoryName.trim()) {
      Alert.alert("Category required", "Enter a category name.");
      return;
    }

    await saveCategory({
      id: "",
      name: categoryName.trim(),
      type: categoryType,
      color: categoryType === "income" ? "#14b8a6" : "#f97316",
      icon: categoryType === "income" ? "cash" : "receipt"
    });
    setCategoryName("");
  }

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-14" contentContainerClassName="pb-8">
      <Text className="text-2xl font-bold text-ink">Settings</Text>
      <Text className="mt-1 text-sm text-slate-600">Manage sync, auth, and local-first behavior.</Text>
      <View className="mt-5">
        <SyncStatusBar />
      </View>

      <View className="rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Synchronization</Text>
        <Text className="mt-2 text-sm text-slate-600">Pending local changes: {sync.pendingCount}</Text>
        <Text className="mt-1 text-sm text-slate-600">Last synced: {sync.lastSyncedAt ?? "Not yet"}</Text>
        {sync.lastError ? <Text className="mt-1 text-sm text-red-600">{sync.lastError}</Text> : null}
        {!isSupabaseConfigured ? (
          <Text className="mt-3 text-sm text-slate-600">Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to enable cloud sync.</Text>
        ) : null}
        <View className="mt-4">
          <Button label={sync.isSyncing ? "Syncing" : "Sync now"} onPress={() => void syncNow()} disabled={sync.isSyncing} />
        </View>
      </View>

      <View className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Categories</Text>
        <TextInput
          placeholder="Category name"
          value={categoryName}
          onChangeText={setCategoryName}
          className="mt-4 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <View className="mt-3 flex-row gap-3">
          <View className="flex-1">
            <Button
              label="Expense"
              variant={categoryType === "expense" ? "primary" : "secondary"}
              onPress={() => setCategoryType("expense")}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Income"
              variant={categoryType === "income" ? "primary" : "secondary"}
              onPress={() => setCategoryType("income")}
            />
          </View>
        </View>
        <View className="mt-3">
          <Button label="Add category" onPress={() => void addCategory()} />
        </View>
        <View className="mt-4">
          {categories.map((category) => (
            <View key={category.id} className="mb-2 flex-row items-center justify-between rounded-lg bg-slate-100 px-3 py-2">
              <Text className="font-semibold text-ink">{category.name}</Text>
              <Button label="Delete" variant="secondary" onPress={() => void deleteCategory(category.id)} />
            </View>
          ))}
        </View>
      </View>

      <View className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <Text className="text-lg font-semibold text-ink">Account</Text>
        <Text className="mt-2 text-sm text-slate-600">Current user: {user?.email ?? user?.id ?? "None"}</Text>
        {authError ? <Text className="mt-2 text-sm text-red-600">{authError}</Text> : null}
        <TextInput
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          className="mt-4 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <TextInput
          secureTextEntry
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          className="mt-3 h-12 rounded-lg border border-slate-300 px-4 text-base text-ink"
        />
        <View className="mt-4 flex-row gap-3">
          <View className="flex-1">
            <Button label="Sign in" onPress={() => void authenticate("sign-in")} variant="secondary" />
          </View>
          <View className="flex-1">
            <Button label="Sign up" onPress={() => void authenticate("sign-up")} />
          </View>
        </View>
        <View className="mt-3">
          <Button label="Sign out" onPress={() => void signOut()} variant="danger" />
        </View>
      </View>
    </ScrollView>
  );
}
