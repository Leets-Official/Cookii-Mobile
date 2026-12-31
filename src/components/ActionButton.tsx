import { NotoSansKR_700Bold } from "@expo-google-fonts/noto-sans-kr/700Bold";
import { useFonts } from "expo-font";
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
  const [loaded] = useFonts({ NotoSansKR_700Bold });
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
          fontFamily: loaded ? "NotoSansKR_700Bold" : undefined,
          fontWeight: loaded ? undefined : "700",
          fontSize: 14,
          lineHeight: 17,
          letterSpacing: 0,
          includeFontPadding: false,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: {
    flex: 1,
    borderWidth: 1,
    borderColor: "transparent",
    height: 42,
    borderRadius: 8,
    backgroundColor: colors.ink,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  secondary: {
    backgroundColor: colors.white,
    borderColor: colors.line,
  },
});
