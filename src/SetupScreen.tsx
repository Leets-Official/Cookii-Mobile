// TODO: 팀 웹 주소 연결 후 이 파일 전체와 App.tsx의 임시 화면 분기를 제거 예정입니다
import { Text, View } from "react-native";

export function SetupScreen() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 12,
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: "700" }}>Cookii</Text>
      <Text>웹 주소를 설정해 주세요.</Text>
    </View>
  );
}
