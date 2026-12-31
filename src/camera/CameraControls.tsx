import { strings } from "../strings";
import { styles } from "./styles";
import type { CameraMode } from "./types";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
export function CameraControls({
  mode,
  controlsLocked,
  changeMode,
  processing,
  recording,
  switchingMode,
  ready,
  remaining,
  stop,
  capture,
  flipCamera,
}: {
  mode: CameraMode;
  controlsLocked: boolean;
  changeMode: (mode: CameraMode) => void;
  processing: boolean;
  recording: boolean;
  switchingMode: boolean;
  ready: boolean;
  remaining?: number;
  stop: () => void;
  capture: () => void;
  flipCamera: () => void;
}) {
  return (
    <View style={styles.controls}>
      {recording ? (
        <View style={styles.modes} />
      ) : (
        <View accessibilityRole="tablist" style={styles.modes}>
          {(["photo", "video"] as const).map((item) => (
            <Pressable
              key={item}
              testID={`camera-mode-${item}`}
              accessibilityRole="tab"
              accessibilityState={{
                selected: mode === item,
                disabled: controlsLocked,
              }}
              disabled={controlsLocked}
              style={styles.modeButton}
              onPress={() => changeMode(item)}
            >
              <Text
                style={[styles.modeText, mode === item && styles.selectedText]}
              >
                {item === "photo" ? strings.camera.photo : strings.camera.video}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.shutterRow}>
        <View style={styles.sideControl} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            processing
              ? strings.camera.saving
              : recording
                ? strings.camera.stop
                : mode === "video"
                  ? strings.camera.start
                  : strings.camera.shutter
          }
          accessibilityState={{
            disabled:
              processing ||
              switchingMode ||
              !ready ||
              (!recording && remaining === 0),
          }}
          disabled={
            processing ||
            switchingMode ||
            !ready ||
            (!recording && remaining === 0)
          }
          style={[
            styles.shutter,
            (!ready || switchingMode || remaining === 0) &&
              !recording &&
              styles.disabled,
          ]}
          onPress={recording ? stop : capture}
        >
          {processing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View
              style={[
                styles.shutterInner,
                mode === "video" && styles.videoShutter,
                recording && styles.stopShutter,
              ]}
            />
          )}
        </Pressable>
        {recording ? (
          <View style={styles.sideControl} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.camera.flipCamera}
            disabled={controlsLocked}
            style={[styles.sideControl, controlsLocked && styles.disabled]}
            onPress={flipCamera}
          >
            <Text style={styles.smallLabel}>{strings.camera.flip}</Text>
          </Pressable>
        )}
      </View>
      {mode === "video" && !recording && remaining !== 0 && (
        <Text style={styles.limit}>{strings.camera.videoLimit}</Text>
      )}
      {remaining === 0 && (
        <Text style={styles.message}>{strings.common.expired}</Text>
      )}
    </View>
  );
}
