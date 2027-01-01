import { strings } from "../strings";
import { styles } from "./styles";
import type { CameraMode } from "./types";
import { Text, View } from "react-native";

function timeLabel(seconds: number) {
  const whole = Math.max(0, Math.ceil(seconds));
  return (
    String(Math.floor(whole / 60)) + ":" + String(whole % 60).padStart(2, "0")
  );
}

export function CameraTimer({
  mode,
  remaining,
  elapsed,
  limit,
  recording,
  showingPreview,
}: {
  mode: CameraMode;
  remaining?: number;
  elapsed: number;
  limit: number;
  recording: boolean;
  showingPreview: boolean;
}) {
  return (
    <View pointerEvents="none" style={styles.timers}>
      {!showingPreview && remaining !== undefined && (
        <Text style={styles.badge}>
          {timeLabel(remaining)} {strings.camera.remaining}
        </Text>
      )}
      {!showingPreview &&
        remaining === undefined &&
        recording &&
        mode === "video" && (
          <View style={styles.recordingBadge} testID="recording-timer">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.recordingTime}
              accessibilityHint={strings.camera.recording}
            >
              {timeLabel(Math.floor(Math.min(elapsed, limit)))} /{" "}
              {timeLabel(limit)}
            </Text>
          </View>
        )}
    </View>
  );
}
