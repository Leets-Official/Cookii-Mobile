import { strings } from "../strings";
import type { CameraMode } from "./types";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useCameraPermissions, useMicrophonePermissions } from "expo-camera";
export function usePermissions(
  mode: CameraMode,
  setMode: (mode: CameraMode) => void,
  setError: (message: string) => void,
) {
  const [permission, requestPermission, refreshPermission] =
    useCameraPermissions();
  const [microphone, requestMicrophone, refreshMicrophone] =
    useMicrophonePermissions();
  const [microphoneNotice, setMicrophoneNotice] = useState(false);
  const allowed =
    permission?.granted && (mode === "photo" || microphone?.granted);
  useEffect(() => {
    let mounted = true;
    // 휴대폰 설정에서 앱으로 돌아오면 변경된 권한을 다시 확인한다.
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        Promise.all([refreshPermission(), refreshMicrophone()])
          .then(([, mic]) => {
            if (mounted && mic.granted) setMicrophoneNotice(false);
          })
          .catch(() => {
            if (mounted) setError(strings.camera.refreshFailed);
          });
      }
    });
    return () => {
      mounted = false;
      listener.remove();
    };
  }, [refreshPermission, refreshMicrophone, setError]);

  async function grantPermissions() {
    try {
      await requestPermission();
      if (mode === "video") {
        const mic = await requestMicrophone();
        if (!mic.granted) {
          setMode("photo");
          setMicrophoneNotice(true);
        }
      }
    } catch {
      setError(strings.camera.permissionFailed);
    }
  }

  async function ensureMicrophone() {
    if (microphone?.granted) return true;
    const result = await requestMicrophone();
    if (!result.granted) {
      setMode("photo");
      setMicrophoneNotice(true);
    }
    return result.granted;
  }
  return {
    allowed,
    grantPermissions,
    ensureMicrophone,
    microphoneNotice,
    closeMicrophoneNotice: () => {
      setMicrophoneNotice(false);
      setMode("photo");
    },
  };
}
