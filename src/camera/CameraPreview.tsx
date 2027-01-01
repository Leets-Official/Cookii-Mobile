import { VIDEO_SECONDS } from "./limits";
import { locale, strings } from "../strings";
import { styles } from "./styles";
import { View, Image, Text, Pressable } from "react-native";
import { useState, useEffect } from "react";
import { VideoView, useVideoPlayer } from "expo-video";
import type { CaptureAsset, MediaResult } from "../media/types";
import { getMediaMetadata } from "../media/mediaMetadata";
import {
  matchSharedSchedule,
  type SharedSchedule,
} from "../records/recordPolicy";

type PreviewProps = {
  schedules?: SharedSchedule[];
  onFinish: (result: MediaResult) => void;
  retake: () => void;
};

function PreviewLayout({
  children,
  uri,
  asset,
  error,
  schedules = [],
  onFinish,
  retake,
}: PreviewProps & {
  children: React.ReactNode;
  uri: string;
  asset: CaptureAsset | null;
  error?: string;
}) {
  const { capturedAt } = getMediaMetadata({ uri });
  const [openedAt] = useState(() => Date.now());
  const schedule = matchSharedSchedule(capturedAt, schedules);
  const time = new Date(capturedAt ?? openedAt).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const stamp = [
    time,
    schedule?.title.trim(),
    typeof schedule?.place === "string" ? schedule.place.trim() : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <View style={styles.preview}>
        {children}
        <View pointerEvents="none" style={styles.stamp}>
          <Text numberOfLines={2} style={styles.stampText}>
            {stamp}
          </Text>
        </View>
      </View>
      <View style={styles.previewActions}>
        {!!error && <Text style={styles.message}>{error}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={!asset || !!error}
          style={[styles.keep, (!asset || !!error) && { opacity: 0.55 }]}
          onPress={() => asset && onFinish({ status: "success", asset })}
        >
          <Text style={styles.buttonText}>
            {!asset && !error ? strings.camera.loading : strings.camera.keep}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.retake}
          onPress={retake}
        >
          <Text style={styles.retakeText}>{strings.camera.retake}</Text>
        </Pressable>
      </View>
    </>
  );
}

function VideoPreview({ uri, ...props }: PreviewProps & { uri: string }) {
  const player = useVideoPlayer(null);
  const [asset, setAsset] = useState<CaptureAsset | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loaded = player.addListener(
      "sourceLoad",
      ({ duration, availableVideoTracks }) => {
        const size = availableVideoTracks[0]?.size;
        if (!active) return;
        if (!size || !Number.isFinite(duration) || duration <= 0) {
          setError(strings.camera.videoInfo);
          return;
        }
        // 녹화 타이머와 별개로 변환된 파일의 실제 길이를 확인한다.
        if (duration > VIDEO_SECONDS) {
          setAsset(null);
          setError(strings.camera.videoTooLong);
          return;
        }
        if (__DEV__)
          console.debug("[Camera] file ms", Math.round(duration * 1000));
        setAsset({
          uri,
          type: "video",
          width: size.width,
          height: size.height,
          duration: duration * 1000,
          mimeType: "video/mp4",
          fileName: "record.mp4",
        });
      },
    );
    const status = player.addListener("statusChange", ({ status }) => {
      if (active && status === "error") setError(strings.camera.videoOpen);
    });
    player.replaceAsync(uri).catch(() => {
      if (active) setError(strings.camera.videoOpen);
    });
    return () => {
      active = false;
      loaded.remove();
      status.remove();
    };
  }, [player, uri]);

  return (
    <PreviewLayout {...props} uri={uri} asset={asset} error={error}>
      <VideoView
        accessibilityLabel={strings.camera.videoPreview}
        player={player}
        style={styles.preview}
        nativeControls
        contentFit="cover"
      />
    </PreviewLayout>
  );
}
export function CameraPreview({
  photo,
  video,
  ...props
}: PreviewProps & { photo: CaptureAsset | null; video: string | null }) {
  if (video) return <VideoPreview key={video} uri={video} {...props} />;
  if (!photo) return null;
  return (
    <PreviewLayout {...props} uri={photo.uri} asset={photo}>
      <Image
        accessibilityLabel={strings.camera.photoPreview}
        source={{ uri: photo.uri }}
        style={styles.preview}
        resizeMode="cover"
      />
    </PreviewLayout>
  );
}
