// TODO: 팀 웹 주소 연결 후 이 파일 전체와 App.tsx의 임시 화면 분기를 제거 예정입니다
import { SaveMediaButton } from "./media/SaveMediaButton";
import { useState } from "react";
import { albumCaptureTime } from "./media/mediaMetadata";
import { strings } from "./strings";
import type { MediaResult } from "./media/types";
import { usePendingGallery, useSelectMedia } from "./media/CaptureProvider";
import { Alert, Button, ScrollView, Text, View } from "react-native";

export function SetupScreen() {
  const select = useSelectMedia();
  const [selection, setSelection] = useState<string[]>([]);
  const [files, setFiles] = useState<{ uri: string; label: string }[]>([]);
  const [viewingAlbum, setViewingAlbum] = useState(false);
  // TODO(web): 남은 개수, 당일 한도와 그날 앨범 이동은 웹에서 연결한다.
  const gallery = {
    galleryLimit: 3,
    dailyLimit: 3,
    onViewAlbum: () => setViewingAlbum(true),
  };
  usePendingGallery(gallery, showGalleryResult);
  async function openGallery(remaining = gallery.galleryLimit) {
    showGalleryResult(await select({ ...gallery, galleryLimit: remaining }));
  }
  function showGalleryResult(result: MediaResult) {
    if (result.status === "error" && !result.issues?.length)
      Alert.alert(result.message);
    if (result.status !== "selected") return;
    // TODO(web): 오늘 대신 웹에서 선택한 앨범 날짜를 전달한다.
    const albumDay = new Date();
    const labels = result.assets.map((asset) => {
      const time = albumCaptureTime(asset, albumDay);
      return [
        asset.fileName,
        time?.toLocaleTimeString("ko-KR", {
          hour: "numeric",
          minute: "2-digit",
        }),
      ]
        .filter(Boolean)
        .join(" · ");
    });
    // 오류 안내와 선택 완료 팝업이 겹치지 않게 정상 파일은 화면에도 남긴다.
    setSelection(labels);
    setFiles(
      result.assets.map((asset, i) => ({ uri: asset.uri, label: labels[i] })),
    );
    if (!result.issues.length) Alert.alert("선택 완료", labels.join("\n"));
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
    if (result.status === "success") {
      setFiles([
        { uri: result.asset.uri, label: result.asset.fileName ?? "촬영 파일" },
      ]);
      Alert.alert("촬영 완료", result.asset.fileName);
    }
  }
  if (__DEV__ && viewingAlbum) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Text>그날 앨범 (테스트)</Text>
        <Text>{selection.join("\n") || "선택한 파일이 없어요."}</Text>
        <Button title="돌아가기" onPress={() => setViewingAlbum(false)} />
      </View>
    );
  }
  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        padding: 24,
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
          <Button title={strings.media.pick} onPress={() => openGallery()} />
          <Button title="남은 기록 0개 테스트" onPress={() => openGallery(0)} />
          <Button title="기록 알림 테스트" onPress={() => openCamera(true)} />
          {/* TODO(web): 앨범 상세 화면 연동 후 아래 저장 테스트 목록 제거 */}
          {files.length > 0 && (
            <Text>최근 촬영 또는 선택 {files.length}개</Text>
          )}
          {files.map(({ uri, label }, i) => (
            <View
              key={uri + i}
              style={{ width: "100%", maxWidth: 340, gap: 6 }}
            >
              <Text numberOfLines={1}>{label}</Text>
              <SaveMediaButton request={{ source: "local", uri }} />
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}
