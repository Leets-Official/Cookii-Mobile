import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { TeamWeb } from "./src/bridge/TeamWeb";
import { CaptureProvider } from "./src/media/CaptureProvider";
import { SetupScreen } from "./src/SetupScreen";

const url = process.env.EXPO_PUBLIC_WEB_URL?.trim();

export default function App() {
  return (
    <SafeAreaProvider>
      <CaptureProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
          <StatusBar style="dark" />
          {/* TODO(web): 팀 웹 연결 후 SetupScreen 분기와 import 제거 */}
          {url ? <TeamWeb uri={url} /> : <SetupScreen />}
        </SafeAreaView>
      </CaptureProvider>
    </SafeAreaProvider>
  );
}
