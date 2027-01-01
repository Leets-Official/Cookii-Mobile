import { discardCapture } from "./temporaryCapture";
import { strings } from "../strings";
import type { CameraMode } from "./types";
import { useRef, useState, useEffect } from "react";
import { Platform } from "react-native";
import type { CameraView, LensInfo } from "expo-camera";
import type { CaptureAsset } from "../media/types";
import { useRecording } from "./useRecording";
import { VIDEO_SECONDS } from "./limits";
import { usePermissions } from "./usePermissions";
import type { RecordNotification } from "../records/recordPolicy";
import { rememberCapture } from "../media/mediaMetadata";
const WIDE_LENS = "AVCaptureDeviceTypeBuiltInWideAngleCamera";
export const ULTRA_WIDE_LENS = "AVCaptureDeviceTypeBuiltInUltraWideCamera";

export function useCamera(
  initialMode: CameraMode,
  expiresAt?: number,
  notification?: RecordNotification,
) {
  const deadline = expiresAt ?? notification?.expiresAt;
  const camera = useRef<CameraView>(null);
  const [mode, setMode] = useState(initialMode);
  const [flashOn, setFlashOn] = useState(false);
  const [halfZoom, setHalfZoom] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [lenses, setLenses] = useState<LensInfo[]>([]);
  const [selectedLens, setSelectedLens] = useState<string | undefined>();
  const [switchingMode, setSwitchingMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<CaptureAsset | null>(null);
  const pending = useRef<string | null>(null);
  const operation = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      discardCapture(pending.current);
      pending.current = null;
    };
  }, []);
  const permissions = usePermissions(mode, setMode, setError);
  const recordingState = useRecording(
    camera,
    pending,
    deadline,
    notification,
    setProcessing,
    setError,
  );
  const { recording, video, record, resetVideo } = recordingState;
  const controlsLocked = recording || processing || switchingMode;
  const continuousHalfZoom =
    facing === "back" && halfZoom && selectedLens !== ULTRA_WIDE_LENS;
  const hasUltraWide =
    continuousHalfZoom ||
    (Platform.OS === "ios" &&
      facing === "back" &&
      lenses.some((lens) => lens.deviceType === ULTRA_WIDE_LENS));
  const showingPreview = video !== null || photo !== null;
  const flashAvailable = facing === "back" && selectedLens !== ULTRA_WIDE_LENS;
  async function changeMode(next: "photo" | "video") {
    if (operation.current || switchingMode || mode === next) return;
    setSwitchingMode(true);

    try {
      if (next === "video" && !(await permissions.ensureMicrophone())) return;
      if (!active.current) return;
      setReady(false);
      resetVideo();
      setError("");
      setHalfZoom(false);
      setSelectedLens(undefined);
      setZoom((value) => Math.max(1, value));
      setMode(next);
    } catch {
      if (active.current) setError(strings.camera.micCheck);
    } finally {
      if (active.current) setSwitchingMode(false);
    }
  }

  function chooseLens(ultraWide: boolean, presetZoom = 1) {
    if (controlsLocked || operation.current) return;
    setHalfZoom(false);
    setZoom(presetZoom);
    const next = ultraWide
      ? ULTRA_WIDE_LENS
      : lenses.find((lens) => lens.deviceType === WIDE_LENS)?.deviceType;
    if (next !== selectedLens) setReady(false);
    setSelectedLens(next);
    if (ultraWide) setFlashOn(false);
  }

  function flipCamera() {
    if (controlsLocked || operation.current) return;
    setReady(false);
    setFlashOn(false);
    setZoom(1);
    setHalfZoom(false);
    setLenses([]);
    setSelectedLens(undefined);
    setFacing(facing === "back" ? "front" : "back");
  }

  async function capture() {
    // 셔터를 연속으로 눌러도 촬영 요청은 한 번만 처리한다.
    if (operation.current || !ready || !camera.current) return;
    operation.current = true;
    const capturedAt = Date.now();
    // 만료 후 새로 찍는 사진과 영상은 일반 기록으로 처리한다.
    const withinWindow = deadline !== undefined && capturedAt < deadline;
    const secondsLeft = withinWindow
      ? (deadline - capturedAt) / 1000
      : VIDEO_SECONDS;
    setError("");
    try {
      if (mode === "photo") {
        setProcessing(true);
        const result = await camera.current.takePictureAsync({
          imageType: "jpg",
        });
        if (!active.current) return discardCapture(result.uri);
        pending.current = result.uri;
        rememberCapture(
          result.uri,
          capturedAt,
          withinWindow ? notification : undefined,
        );
        setPhoto({
          uri: result.uri,
          width: result.width,
          height: result.height,
          type: "image",
          mimeType: "image/jpeg",
          fileName: "record.jpg",
        });
      } else {
        await record(camera.current, secondsLeft, capturedAt);
      }
    } catch {
      if (active.current) setError(strings.camera.captureFailed);
    } finally {
      operation.current = false;
      if (active.current) {
        setProcessing(false);
      }
    }
  }

  function keepCapture() {
    // 남긴 파일의 수명은 촬영 결과를 받은 쪽에서 관리한다.
    pending.current = null;
  }

  function retake() {
    discardCapture(pending.current);
    pending.current = null;
    setMode("photo");
    setError("");
    setReady(false);
    setPhoto(null);
    resetVideo();
  }
  return {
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
  };
}
