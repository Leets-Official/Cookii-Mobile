import { discardCapture } from "./temporaryCapture";
import { strings } from "../strings";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AppState, Platform } from "react-native";
import type { CameraView } from "expo-camera";
import { requireNativeModule } from "expo";
import type { RecordNotification } from "../records/recordPolicy";
import { rememberCapture } from "../media/mediaMetadata";
import { VIDEO_SECONDS } from "./limits";

export function useRecording(
  camera: RefObject<CameraView | null>,
  pending: RefObject<string | null>,
  expiresAt: number | undefined,
  notification: RecordNotification | undefined,
  setProcessing: (value: boolean) => void,
  setError: (message: string) => void,
) {
  const [recording, setRecording] = useState(false);
  const [limit, setLimit] = useState(VIDEO_SECONDS);
  const [elapsed, setElapsed] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [video, setVideo] = useState<string | null>(null);
  const requestedAt = useRef(0);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const clearClock = useCallback(() => {
    if (clock.current != null) clearInterval(clock.current);
    clock.current = null;
  }, []);
  const recordingRef = useRef(false);
  const active = useRef(true);
  const timedRecording = useRef(false);
  const stopping = useRef(false);
  const remaining =
    expiresAt === undefined || now >= expiresAt
      ? undefined
      : (expiresAt - now) / 1000;
  const stop = useCallback(() => {
    if (!recordingRef.current || stopping.current) return;
    stopping.current = true;
    clearClock();
    if (__DEV__)
      console.debug(
        "[Camera] stop ms",
        Math.round(performance.now() - requestedAt.current),
      );
    setProcessing(true);
    camera.current?.stopRecording();
  }, [camera, clearClock, setProcessing]);

  useEffect(() => {
    active.current = true;
    const timer =
      expiresAt === undefined
        ? undefined
        : setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (current >= expiresAt) clearInterval(timer);
            if (
              timedRecording.current &&
              current >= expiresAt &&
              recordingRef.current
            )
              stop();
          }, 200);
    const subscription = AppState.addEventListener("change", (state) => {
      setNow(Date.now());
      if (state !== "active") stop();
    });
    return () => {
      active.current = false;
      clearInterval(timer);
      clearClock();
      subscription.remove();
    };
  }, [expiresAt, stop, clearClock]);

  async function record(
    device: CameraView,
    secondsLeft: number,
    capturedAt: number,
  ) {
    // 알림 시간이 30초보다 적게 남으면 마감 시각에 녹화를 종료한다.
    let unfinished: string | null = null;
    try {
      timedRecording.current =
        expiresAt !== undefined && capturedAt < expiresAt;
      const maxDuration = Math.min(VIDEO_SECONDS, secondsLeft);
      setLimit(maxDuration);
      setElapsed(0);
      stopping.current = false;
      recordingRef.current = true;
      setRecording(true);
      requestedAt.current = performance.now();
      const result = await device.recordAsync({
        maxDuration,
        progressUpdateInterval: 0.1,
        codec: "avc1",
      });
      unfinished = result?.uri ?? null;
      clearClock();
      recordingRef.current = false;
      if (!active.current) return;
      setRecording(false);
      setProcessing(true);
      if (result?.uri) {
        // iOS에서 MOV로 저장된 영상만 MP4로 변환한다.
        const uri =
          Platform.OS === "ios" && /\.mov$/i.test(result.uri)
            ? await requireNativeModule<{
                exportMP4(input: string): Promise<string>;
              }>("CookiiVideo").exportMP4(result.uri)
            : result.uri;
        unfinished = uri;
        if (!/\.mp4$/i.test(uri))
          throw new Error("Unexpected camera container");
        if (active.current) {
          rememberCapture(
            uri,
            capturedAt,
            timedRecording.current ? notification : undefined,
          );
          pending.current = uri;
          unfinished = null;
          setVideo(uri);
        }
      } else if (active.current) setError(strings.camera.videoFailed);
    } finally {
      discardCapture(unfinished);
      clearClock();
      recordingRef.current = false;
      if (active.current) setRecording(false);
    }
  }
  function progress({ duration }: { duration: number }) {
    if (!recordingRef.current || stopping.current) return;
    // iOS는 녹화 시간 갱신이 늦어질 수 있어 첫 이벤트부터 경과 시간을 직접 계산한다.
    if (Platform.OS === "ios") {
      if (clock.current === null) {
        const start = performance.now() - duration * 1000;
        if (__DEV__)
          console.debug(
            "[Camera] started ms",
            Math.round(start - requestedAt.current),
          );
        clock.current = setInterval(() => {
          const seconds = Math.floor((performance.now() - start) / 1000);
          setElapsed(seconds);
        }, 100);
      }
    } else {
      setElapsed(duration);
    }
    if (duration >= VIDEO_SECONDS) stop();
  }
  return {
    recording,
    elapsed,
    limit,
    remaining,
    stop,
    record,
    video,
    progress,
    resetVideo: () => {
      setVideo(null);
      setElapsed(0);
    },
  };
}
