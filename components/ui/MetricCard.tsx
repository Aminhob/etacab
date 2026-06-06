import { Text, View } from "react-native";

interface MetricCardProps {
  label: string;
  value: string;
  tone?: "default" | "income" | "expense";
}

export function MetricCard({ label, value, tone = "default" }: MetricCardProps) {
  const toneClass =
    tone === "income" ? "border-mint" : tone === "expense" ? "border-coral" : "border-slate-300";

  return (
    <View className={`flex-1 rounded-lg border bg-white p-4 ${toneClass}`}>
      <Text className="text-xs font-medium uppercase text-slate-500">{label}</Text>
      <Text className="mt-2 text-xl font-bold text-ink">{value}</Text>
    </View>
  );
}
