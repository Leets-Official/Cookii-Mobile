import { strings } from "../strings";
import type {
  RecordNotification,
  SharedSchedule,
} from "../records/recordPolicy";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal, Linking } from "react-native";
import { Camera } from "expo-camera";
import { NoticeDialog } from "../components/NoticeDialog";
import { CameraScreen } from "../camera/CameraScreen";
import { selectGallery } from "./picker";
import type { MediaAction, MediaResult } from "./types";

type Select = (
  action: MediaAction,
  expiresAt?: number,
  notification?: RecordNotification,
  schedules?: SharedSchedule[],
) => Promise<MediaResult>;
const CaptureContext = createContext<Select | null>(null);

export function useSelectMedia() {
  const select = useContext(CaptureContext);
  if (!select) throw new Error("CaptureProvider가 필요합니다.");
  return select;
}

export function CaptureProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<{
    mode: "photo" | "video";
    expiresAt?: number;
    notification?: RecordNotification;
    schedules?: SharedSchedule[];
  } | null>(null);
  const resolver = useRef<((result: MediaResult) => void) | null>(null);
  const busy = useRef(false);
  const [fileError, setFileError] = useState<
    "INVALID_FILE" | "VIDEO_TOO_LONG"
  >();
  const [permissionNotice, setPermissionNotice] = useState(false);
  const [noticeError, setNoticeError] = useState("");

  function finish(result: MediaResult) {
    const resolve = resolver.current;
    resolver.current = null;
    setRequest(null);
    resolve?.(result);
  }

  useEffect(
    () => () => {
      resolver.current?.({ status: "cancelled" });
      resolver.current = null;
    },
    [],
  );

  async function select(
    action: MediaAction,
    expiresAt?: number,
    notification?: RecordNotification,
    schedules?: SharedSchedule[],
  ): Promise<MediaResult> {
    if (busy.current) return { status: "error", message: strings.media.busy };
    if (
      expiresAt !== undefined &&
      (!Number.isFinite(expiresAt) || expiresAt <= Date.now())
    ) {
      return { status: "error", message: strings.common.expired };
    }
    busy.current = true;
    try {
      if (typeof action === "object") {
        const result = await selectGallery(action.galleryLimit);
        if (result.status === "error" && result.code) setFileError(result.code);
        return result;
      }
      let permission = await Camera.getCameraPermissionsAsync();
      if (!permission.granted && permission.canAskAgain)
        permission = await Camera.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setNoticeError("");
        setPermissionNotice(true);
        return { status: "cancelled" };
      }
      return await new Promise<MediaResult>((resolve) => {
        resolver.current = resolve;
        setRequest({ mode: action, expiresAt, notification, schedules });
      });
    } catch {
      return {
        status: "error",
        message: strings.media.cameraCheck,
      };
    } finally {
      busy.current = false;
    }
  }

  return (
    <CaptureContext.Provider value={select}>
      {children}
      <NoticeDialog
        visible={!!fileError}
        title={
          fileError === "VIDEO_TOO_LONG"
            ? strings.common.tooLong
            : strings.common.invalidFile
        }
        message={
          fileError === "INVALID_FILE"
            ? strings.common.chooseAnother
            : undefined
        }
        onClose={() => setFileError(undefined)}
      />
      <NoticeDialog
        visible={permissionNotice}
        title={strings.media.cameraDenied}
        message={noticeError || strings.media.cameraHint}
        onClose={() => setPermissionNotice(false)}
        onSettings={() => {
          Linking.openSettings()
            .then(() => setPermissionNotice(false))
            .catch(() => setNoticeError(strings.media.settingsHint));
        }}
      />
      <Modal
        visible={request !== null}
        animationType="slide"
        onRequestClose={() => finish({ status: "cancelled" })}
      >
        {request && <CameraScreen {...request} onFinish={finish} />}
      </Modal>
    </CaptureContext.Provider>
  );
}
