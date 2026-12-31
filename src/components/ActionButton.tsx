import { Pressable, Text, StyleSheet } from "react-native";
import { colors } from "./colors";
export function ActionButton({
  label,
  onPress,
  testID,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      style={[s.button, secondary && s.secondary, disabled && { opacity: 0.5 }]}
    >
      <Text
        style={{
          color: secondary ? colors.ink : colors.white,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: {
    flexGrow: 1,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: colors.ink,
    justifyContent: "center",
    alignItems: "center",
    padding: 10,
  },
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
