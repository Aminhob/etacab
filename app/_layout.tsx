import "@/global.css";

import { Stack } from "expo-router";
import { useEffect } from "react";

import { useAuthStore } from "@/store/authStore";
import { useFinanceStore } from "@/store/financeStore";

export default function RootLayout() {
  const hydrateFinance = useFinanceStore((state) => state.hydrate);
  const hydrateAuth = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    void hydrateAuth();
    void hydrateFinance();
  }, [hydrateAuth, hydrateFinance]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
