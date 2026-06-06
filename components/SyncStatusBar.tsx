import { Text, View } from "react-native";

import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useFinanceStore } from "@/store/financeStore";

export function SyncStatusBar() {
  const sync = useFinanceStore((state) => state.sync);
  const { isOnline } = useNetworkStatus();

  const label = sync.isSyncing
    ? "Syncing"
    : sync.pendingCount > 0
      ? `${sync.pendingCount} pending`
      : "Synced";

  return (
    <View className="mb-4 flex-row items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
      <View>
        <Text className="text-xs font-medium uppercase text-slate-500">Offline-first status</Text>
        <Text className="text-sm font-semibold text-ink">{label}</Text>
      </View>
      <View className={`rounded-full px-3 py-1 ${isOnline ? "bg-mint" : "bg-slate-700"}`}>
        <Text className="text-xs font-semibold text-white">{isOnline ? "Online" : "Offline"}</Text>
      </View>
    </View>
  );
}
