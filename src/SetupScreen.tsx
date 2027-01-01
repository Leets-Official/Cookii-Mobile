// TODO: 팀 웹 주소 연결 후 이 파일 전체와 App.tsx의 임시 화면 분기를 제거 예정입니다
import { getMediaMetadata } from "./media/mediaMetadata";
import { strings } from "./strings";
import { useSelectMedia } from "./media/CaptureProvider";
import { Alert, Button, Text, View } from "react-native";

export function SetupScreen() {
  const select = useSelectMedia();
  async function openGallery() {
    const result = await select("gallery");
    if (result.status === "error" && !result.code) Alert.alert(result.message);
    if (result.status !== "success") return;
    const { capturedAt } = getMediaMetadata(result.asset);
    Alert.alert(
      "선택 완료",
      [
        result.asset.fileName,
        capturedAt == null ? undefined : new Date(capturedAt).toLocaleString(),
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }
  async function openCamera(withTimer = false) {
    const now = Date.now();
    // TODO(web): 실제 함께 일정 연결 후 기록 알림 테스트용 일정 제거
    const schedule = {
      id: "demo-date",
      title: "크리스마스 데이트",
      place: "성수동",
      shared: true,
      startsAt: now,
      endsAt: now + 60 * 60_000,
    };
    const result = await select(
      "photo",
      withTimer ? now + 300_000 : undefined,
      undefined,
      withTimer ? [schedule] : undefined,
    );
    if (result.status === "error") Alert.alert(result.message);
    if (result.status === "success")
      Alert.alert("촬영 완료", result.asset.fileName);
  }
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
      {__DEV__ && (
        <>
          <Button title="카메라" onPress={() => openCamera()} />
          <Button title={strings.media.pick} onPress={openGallery} />
          <Button title="기록 알림 테스트" onPress={() => openCamera(true)} />
        </>
      )}
    </View>
  );
}
