import { strings } from "../strings";
import { Modal, StyleSheet, Text, View } from "react-native";
import { ActionButton } from "./ActionButton";
export function NoticeDialog({
  visible,
  title,
  message,
  onClose,
  onSettings,
  action,
}: {
  visible: boolean;
  title: string;
  message?: string;
  onClose: () => void;
  onSettings?: () => void;
  action?: { label: string; onPress: () => void };
}) {
  const primary =
    action ??
    (onSettings
      ? { label: strings.common.goSettings, onPress: onSettings }
      : undefined);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View accessibilityViewIsModal style={s.card}>
          <Text style={s.title}>{title}</Text>
          {!!message && <Text style={s.message}>{message}</Text>}
          <View style={s.row}>
            <ActionButton
              label={onSettings ? strings.common.close : strings.common.confirm}
              secondary={!!primary}
              onPress={onClose}
            />
            {primary && <ActionButton {...primary} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#0007",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 312,
    borderRadius: 16,
    backgroundColor: "#fff",
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#18181b",
    textAlign: "center",
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
    color: "#71717a",
    textAlign: "center",
  },
  row: { flexDirection: "row", gap: 12, marginTop: 8 },
});
