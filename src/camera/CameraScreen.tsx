import { strings } from "../strings";
import { styles } from "./styles";
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CameraView } from "expo-camera";
import { CameraTimer } from "./CameraTimer";
import { CameraControls } from "./CameraControls";
import { CameraPreview } from "./CameraPreview";
import { CameraZoom } from "./CameraZoom";
import { useCamera } from "./useCamera";
import type {
  RecordNotification,
  SharedSchedule,
} from "../records/recordPolicy";
import { NoticeDialog } from "../components/NoticeDialog";
import type { MediaResult } from "../media/types";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
export function CameraScreen({
  mode: initialMode,
  expiresAt,
  notification,
  schedules,
  onFinish,
}: {
  mode: "photo" | "video";
  expiresAt?: number;
  notification?: RecordNotification;
  schedules?: SharedSchedule[];
  onFinish: (result: MediaResult) => void;
}) {
  const {
    camera,
    mode,
    flashOn,
    setFlashOn,
    zoom,
    setZoom,
    selectedLens,
    setLenses,
    switchingMode,
    ready,
    setReady,
    processing,
    facing,
    error,
    setError,
    photo,
    controlsLocked,
    continuousHalfZoom,
    setHalfZoom,
    hasUltraWide,
    showingPreview,
    flashAvailable,
    changeMode,
    chooseLens,
    flipCamera,
    capture,
    retake,
    keepCapture,
    permissions,
    recordingState,
  } = useCamera(initialMode, expiresAt, notification);
  const { allowed, grantPermissions, microphoneNotice, closeMicrophoneNotice } =
    permissions;
  const { recording, elapsed, limit, remaining, stop, video, progress } =
    recordingState;
  const adjustmentsLocked = processing || switchingMode || !ready;
  const flashDisabled = adjustmentsLocked || !flashAvailable;
  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="light" />
      <NoticeDialog
        visible={microphoneNotice}
        title={strings.camera.micDenied}
        message={strings.camera.micHint}
        onClose={closeMicrophoneNotice}
        onSettings={() =>
          Linking.openSettings().catch(() =>
            setError(strings.common.settingsFailed),
          )
        }
      />
      <View style={[styles.toolbar, showingPreview && styles.previewToolbar]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            showingPreview
              ? strings.camera.previewBack
              : strings.camera.closeCamera
          }
          testID={showingPreview ? "preview-back" : "camera-close"}
          hitSlop={8}
          style={styles.toolbarButton}
          onPress={
            showingPreview ? retake : () => onFinish({ status: "cancelled" })
          }
        >
          <Text style={showingPreview ? styles.backArrow : styles.close}>
            {showingPreview ? "←" : "×"}
          </Text>
        </Pressable>

        <CameraTimer
          {...{ mode, remaining, elapsed, limit, showingPreview, recording }}
        />
        {!showingPreview ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              flashOn ? strings.camera.disableFlash : strings.camera.enableFlash
            }
            accessibilityState={{
              disabled: flashDisabled,
              selected: flashOn,
            }}
            disabled={flashDisabled}
            style={[styles.toolbarButton, flashDisabled && styles.disabled]}
            onPress={() => setFlashOn(!flashOn)}
          >
            <Text style={[styles.flash, flashOn && styles.selectedText]}>
              {strings.camera.flash}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.toolbarButton} />
        )}
      </View>

      {showingPreview ? (
        <CameraPreview
          {...{ video, photo, retake, schedules }}
          onFinish={(result) => {
            if (result.status === "success") keepCapture();
            onFinish(result);
          }}
        />
      ) : !allowed ? (
        <View style={styles.permissions}>
          <Text style={styles.message}>
            {mode === "video"
              ? strings.camera.allowVideo
              : strings.camera.allowPhoto}
          </Text>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            testID="camera-grant-permissions"
            onPress={grantPermissions}
          >
            <Text style={styles.buttonText}>{strings.camera.grant}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Linking.openSettings().catch(() =>
                setError(strings.camera.checkSettings),
              )
            }
          >
            <Text style={styles.message}>{strings.common.settings}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.camera}>
            <CameraView
              key={mode + facing + (selectedLens ?? "default")}
              ref={camera}
              style={StyleSheet.absoluteFill}
              facing={facing}
              mode={mode === "video" ? "video" : "picture"}
              videoQuality="1080p"
              flash={
                mode === "photo" && flashOn && flashAvailable ? "on" : "off"
              }
              enableTorch={mode === "video" && flashOn && flashAvailable}
              {...{
                cookiiZoomRatio: continuousHalfZoom ? zoom : Math.max(1, zoom),
                ...(__DEV__ && Platform.OS === "ios"
                  ? {
                      onCookiiDiagnostics: ({
                        nativeEvent,
                      }: {
                        nativeEvent: Record<string, unknown>;
                      }) =>
                        console.debug(
                          "[CameraStart]",
                          JSON.stringify(nativeEvent),
                        ),
                    }
                  : {}),
                onCookiiZoomRange: ({
                  nativeEvent,
                }: {
                  nativeEvent: { halfZoom: boolean };
                }) => setHalfZoom(nativeEvent.halfZoom),
              }}
              selectedLens={
                Platform.OS === "ios"
                  ? (selectedLens ??
                    (facing === "back" ? "cookiiRearVideo" : undefined))
                  : undefined
              }
              onAvailableLensesChanged={({ lenses: available }) =>
                setLenses(available)
              }
              onCameraReady={() => setReady(true)}
              onMountError={() => {
                setReady(false);
                setError(strings.camera.openFailed);
              }}
              onRecordingProgress={progress}
            />
            <CameraZoom
              {...{
                zoom,
                setZoom,
                selectedLens,
                chooseLens,
                adjustmentsLocked,
                recording,
                continuousHalfZoom,
                hasUltraWide,
              }}
            />
          </View>
          <CameraControls
            {...{
              mode,
              controlsLocked,
              changeMode,
              processing,
              recording,
              switchingMode,
              ready,
              stop,
              capture,
              flipCamera,
            }}
          />
        </>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={styles.message}>
          {error}
        </Text>
      )}
    </SafeAreaView>
  );
}
