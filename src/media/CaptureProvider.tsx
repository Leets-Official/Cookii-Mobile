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
import { Modal, Linking, Platform } from "react-native";
import { Camera } from "expo-camera";
import { NoticeDialog } from "../components/NoticeDialog";
import { CameraScreen } from "../camera/CameraScreen";
import { recoverGallery, selectGallery } from "./picker";
import type {
  GalleryIssue,
  GalleryRequest,
  MediaAction,
  MediaResult,
} from "./types";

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

type GalleryNotice = { issues: GalleryIssue[]; request: GalleryRequest };
const GalleryNoticeContext = createContext<
  ((notice: GalleryNotice) => void) | null
>(null);

function notifyGallery(
  result: MediaResult,
  request: GalleryRequest,
  show: (notice: GalleryNotice) => void,
) {
  if (
    (result.status === "selected" || result.status === "error") &&
    result.issues?.length
  ) {
    show({ issues: result.issues, request });
  }
}

export function usePendingGallery(
  request: GalleryRequest,
  onResult: (result: MediaResult) => void,
) {
  const show = useContext(GalleryNoticeContext);
  const recovery = useRef<ReturnType<typeof recoverGallery> | null>(null);
  const delivered = useRef(false);
  useEffect(() => {
    if (Platform.OS !== "android" || delivered.current) return;
    let active = true;
    // 개발 모드에서 effect가 다시 실행되어도 같은 복구 요청을 공유한다.
    recovery.current ??= recoverGallery(request.galleryLimit);
    recovery.current.then((result) => {
      if (!active || delivered.current) return;
      delivered.current = true;
      recovery.current = null;
      if (!result || result.status === "cancelled") return;
      if (show) notifyGallery(result, request, show);
      onResult(result);
    });
    return () => {
      active = false;
    };
  }, [request, onResult, show]);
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
  const [notice, setNotice] = useState<GalleryNotice>();
  function dismissIssue() {
    setNotice((current) =>
      current && current.issues.length > 1
        ? { ...current, issues: current.issues.slice(1) }
        : undefined,
    );
  }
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
        // iOS 선택 창이 닫히기 전에 안내 팝업이 열려 가려지는 현상을 피한다.
        if (
          Platform.OS === "ios" &&
          action.galleryLimit > 0 &&
          result.status !== "cancelled"
        ) {
          await new Promise<void>((resolve) => setTimeout(resolve, 500));
        }
        notifyGallery(result, action, setNotice);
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
      <GalleryNoticeContext.Provider value={setNotice}>
        {children}
      </GalleryNoticeContext.Provider>
      {notice && (
        <NoticeDialog
          visible
          title={
            notice.issues[0] === "LIMIT_REACHED"
              ? strings.media.limitTitle.replace(
                  "{count}",
                  String(notice.request.dailyLimit),
                )
              : notice.issues[0] === "VIDEO_TOO_LONG"
                ? strings.common.tooLong
                : strings.common.invalidFile
          }
          message={
            notice.issues[0] === "INVALID_FILE"
              ? strings.common.chooseAnother
              : undefined
          }
          onClose={dismissIssue}
          action={
            notice.issues[0] === "LIMIT_REACHED"
              ? {
                  label: strings.media.viewAlbum,
                  onPress: () => {
                    dismissIssue();
                    notice.request.onViewAlbum();
                  },
                }
              : undefined
          }
        />
      )}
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
