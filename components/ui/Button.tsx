import { Pressable, Text } from "react-native";

type ButtonVariant = "primary" | "secondary" | "danger";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
}

const styles: Record<ButtonVariant, string> = {
  primary: "bg-ink",
  secondary: "bg-slate-200",
  danger: "bg-red-600"
};

const textStyles: Record<ButtonVariant, string> = {
  primary: "text-white",
  secondary: "text-ink",
  danger: "text-white"
};

export function Button({ label, onPress, variant = "primary", disabled = false }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`h-12 items-center justify-center rounded-lg px-4 ${styles[variant]} ${disabled ? "opacity-50" : ""}`}
    >
      <Text className={`text-sm font-semibold ${textStyles[variant]}`}>{label}</Text>
    </Pressable>
  );
}
