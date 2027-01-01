import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { ActionButton } from "../components/ActionButton";
import { colors } from "../components/colors";
import { strings } from "../strings";
import { parseWebUrl } from "./webUrl";

export function TeamWeb({ uri }: { uri: string }) {
  const [failed, setFailed] = useState(false);
  const url = parseWebUrl(uri);

  if (!url || failed) {
    return (
      <View style={styles.notice}>
        <Text accessibilityRole="alert" style={styles.message}>
          {url ? strings.web.loadFailed : strings.web.invalidUrl}
        </Text>
        {url && (
          <View style={styles.actions}>
            <ActionButton
              label={strings.web.retry}
              onPress={() => setFailed(false)}
            />
          </View>
        )}
      </View>
    );
  }

  return (
    <WebView
      source={{ uri: url.href }}
      originWhitelist={[url.origin]}
      // originWhitelist는 접두사만 비교하므로 호스트와 포트까지 다시 확인한다.
      onShouldStartLoadWithRequest={(request) =>
        parseWebUrl(request.url)?.origin === url.origin
      }
      onError={() => setFailed(true)}
      onHttpError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  notice: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 20,
  },
  message: { color: colors.ink, textAlign: "center", lineHeight: 22 },
  actions: { flexDirection: "row", width: "100%", maxWidth: 264 },
});
