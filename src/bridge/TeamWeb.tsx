import { WebView } from "react-native-webview";

export function TeamWeb({ uri }: { uri: string }) {
  const url = new URL(uri);
  if (url.protocol !== "https:") {
    throw new Error("팀 웹 주소는 HTTPS여야 합니다.");
  }
  return <WebView source={{ uri }} originWhitelist={[url.origin]} />;
}
