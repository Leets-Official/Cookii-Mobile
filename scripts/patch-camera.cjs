// Expo Camera 58.0.15에서 기기별 줌 배율을 적용하고 녹화 시작 후 조명을 복원한다.
const fs = require("node:fs");
const path = require("node:path");
const root = path.dirname(require.resolve("expo-camera/package.json"));
const android = "android/src/main/java/expo/modules/camera/";
const files = new Map();
function change(file, before, after) {
  const target = path.join(root, file);
  const source = files.get(target) ?? fs.readFileSync(target, "utf8");
  if (source.includes(after)) return;
  if (source.split(before).length !== 2)
    throw Error("Review camera patch for " + file);
  files.set(target, source.replace(before, after));
}
change(
  "ios/CameraViewModule.swift",
  '      Prop("zoom")',
  `      Prop("cookiiZoomRatio") { (view, ratio: Double?) in
        view.cookiiZoomRatio = ratio.map { CGFloat($0) }
      }

      Prop("zoom")`,
);
change(
  "ios/Current/CameraView.swift",
  "  var zoom: CGFloat = 0 {",
  `  func restoreRecordingTorch() {
    sessionQueue.async { [weak self] in
      guard let self, self.torchEnabled else { return }
      self.sessionManager.enableTorch()
    }
  }

  var cookiiZoomRatio: CGFloat? {
    didSet { sessionQueue.async { self.sessionManager.updateZoom() } }
  }

  var zoom: CGFloat = 0 {`,
);
const session = "ios/Current/CameraSessionManager.swift";
change(
  session,
  "  var zoom: CGFloat { get }",
  "  var cookiiZoomRatio: CGFloat? { get }\n  var zoom: CGFloat { get }",
);
change(
  session,
  "      device.videoZoomFactor = minZoomFactor * pow(device.activeFormat.videoMaxZoomFactor / minZoomFactor, delegate.zoom)",
  `      let target = delegate.cookiiZoomRatio.map { minZoomFactor * $0 }
        ?? (minZoomFactor * pow(device.activeFormat.videoMaxZoomFactor / minZoomFactor, delegate.zoom))
      device.videoZoomFactor = min(device.maxAvailableVideoZoomFactor, max(device.minAvailableVideoZoomFactor, target))`,
);
const video = "ios/Current/CameraVideoRecording.swift";
change(
  video,
  "protocol CameraVideoRecordingDelegate: AnyObject {",
  "protocol CameraVideoRecordingDelegate: AnyObject {\n  func restoreRecordingTorch()",
);
const start =
  "  func fileOutput(_ output: AVCaptureFileOutput, didStartRecordingTo fileURL: URL, from connections: [AVCaptureConnection]) {";
change(video, start, start + "\n    delegate?.restoreRecordingTorch()");
change(
  android + "CameraViewModule.kt",
  '      Prop("zoom")',
  `      Prop("cookiiZoomRatio") { view, ratio: Float? ->
        view.cookiiZoomRatio = ratio
      }

      Prop("zoom")`,
);
const view = android + "ExpoCameraView.kt";
change(
  view,
  "  var zoom: Float = 0f",
  `  var cookiiZoomRatio: Float? = null
    set(value) {
      field = value
      setCameraZoom(zoom)
    }

  var zoom: Float = 0f`,
);
change(
  view,
  "    val targetZoomRatio = max(1f, min(maxZoomRatio, value.coerceIn(0f, 1f) * maxZoomRatio))",
  `    val requestedRatio = cookiiZoomRatio ?: (value.coerceIn(0f, 1f) * maxZoomRatio)
    val targetZoomRatio = max(1f, min(maxZoomRatio, requestedRatio))`,
);
change(
  view,
  "            is VideoRecordEvent.Start -> {",
  "            is VideoRecordEvent.Start -> {\n              if (enableTorch) setTorchEnabled(true)",
);
// 초광각과 광각 사이를 전환할 때 후면 카메라 입력을 유지한다.
change(
  "ios/CameraViewModule.swift",
  '"onCameraReady",',
  '"onCookiiZoomRange", "onCameraReady",',
);
change(
  "ios/Current/CameraView.swift",
  "  let onCameraReady = EventDispatcher()",
  `  let onCookiiZoomRange = EventDispatcher()
  let onCameraReady = EventDispatcher()`,
);
change(
  session,
  "    let selectedDevice = lenses.first {",
  `    if delegate.selectedLens == "cookiiRearVideo", delegate.presetCamera == .back,
       let virtual = lenses.first(where: {
         ($0.deviceType == .builtInTripleCamera || $0.deviceType == .builtInDualWideCamera)
           && wideLensZoomFactor($0) > 1
       }) {
      addDevice(virtual, minZoomFactor: wideLensZoomFactor(virtual))
      return
    }

    let selectedDevice = lenses.first {`,
);
change(
  session,
  "  func updateZoom() {",
  `  func supportsHalfZoom() -> Bool {
    guard let device = captureDeviceInput?.device, minZoomFactor > 1 else { return false }
    return device.minAvailableVideoZoomFactor <= minZoomFactor * 0.5
  }

  func updateZoom() {`,
);
if (
  !fs
    .readFileSync(path.join(root, "ios/Current/CameraView.swift"), "utf8")
    .includes("self.onCookiiZoomRange(")
)
  change(
    "ios/Current/CameraView.swift",
    `      self.sessionManager.updateCameraIsActive()
      DispatchQueue.main.async {
        self.onCameraReady()`,
    `      self.sessionManager.updateCameraIsActive()
      self.sessionManager.updateZoom()
      let halfZoom = self.sessionManager.supportsHalfZoom()
      DispatchQueue.main.async {
        self.onCookiiZoomRange(["halfZoom": halfZoom])
        self.onCameraReady()`,
  );
change(
  android + "CameraViewModule.kt",
  '  "onCameraReady",',
  '  "onCookiiZoomRange",\n  "onCameraReady",',
);
change(
  view,
  "  private val onCameraReady by EventDispatcher<Unit>()",
  `  private val onCookiiZoomRange by EventDispatcher<Map<String, Any>>()
  private val onCameraReady by EventDispatcher<Unit>()`,
);
change(
  view,
  "          onCameraReady(Unit)",
  `          val minRatio = cameraInfo.zoomState.value?.minZoomRatio ?: 1f
          onCookiiZoomRange(mapOf("halfZoom" to (minRatio <= 0.5f)))
          setCameraZoom(zoom)
          onCameraReady(Unit)`,
);
change(
  view,
  "    val targetZoomRatio = max(1f, min(maxZoomRatio, requestedRatio))",
  `    val targetZoomRatio = max(1f, min(maxZoomRatio, requestedRatio))
    val minRatio = camera?.cameraInfo?.zoomState?.value?.minZoomRatio ?: 1f
    val activeRatio = cookiiZoomRatio?.coerceIn(minRatio, maxZoomRatio) ?: targetZoomRatio`,
);
change(
  view,
  "    camera?.cameraControl?.setZoomRatio(targetZoomRatio)",
  "    camera?.cameraControl?.setZoomRatio(activeRatio)",
);
// 첫 프레임 지연을 줄이기 위해 미리보기 전에 녹화 연결을 준비한다.
change(
  "ios/Current/CameraView.swift",
  "      self.sessionManager.updateCameraIsActive()\n      self.sessionManager.updateZoom()",
  `      if self.mode == .video, let output = self.sessionManager.currentVideoFileOutput,
         let connection = output.connection(with: .video) {
        if connection.isVideoStabilizationSupported {
          connection.preferredVideoStabilizationMode = self.videoStabilizationMode.toAVCaptureVideoStabilizationMode()
        }
        if output.availableVideoCodecTypes.contains(.h264) {
          output.setOutputSettings([AVVideoCodecKey: AVVideoCodecType.h264], for: connection)
        }
      }
      self.sessionManager.updateCameraIsActive()
      self.sessionManager.updateZoom()`,
);
change(
  video,
  "    if connection.isVideoStabilizationSupported {",
  "    if connection.isVideoStabilizationSupported && connection.preferredVideoStabilizationMode != avMode {",
);
change(
  video,
  "        videoFileOutput.setOutputSettings(outputSettings, for: connection)",
  `        let currentCodec = videoFileOutput.outputSettings(for: connection)[AVVideoCodecKey] as? String
        if currentCodec != codecType.rawValue || delegate?.videoBitrate != nil {
          videoFileOutput.setOutputSettings(outputSettings, for: connection)
        }`,
);
change(
  session,
  "        device.torchMode = delegate.torchEnabled ? .on : .off",
  `        let wanted: AVCaptureDevice.TorchMode = delegate.torchEnabled ? .on : .off
        if device.torchMode != wanted || (delegate.torchEnabled && !device.isTorchActive) {
          device.torchMode = wanted
        }`,
);
// 미리보기와 녹화에 같은 렌즈 전환 규칙을 적용한다.
change(
  "ios/Current/CameraView.swift",
  "    await videoRecording.record(options: options, videoFileOutput: videoFileOutput, promise: promise)",
  `    if videoFileOutput.isPrimaryConstituentDeviceSwitchingBehaviorForRecordingEnabled {
      videoFileOutput.isPrimaryConstituentDeviceSwitchingBehaviorForRecordingEnabled = false
    }
    await videoRecording.record(options: options, videoFileOutput: videoFileOutput, promise: promise)`,
);

// 개발 중에는 카메라 설정만 기록하고 영상과 소리는 수집하지 않는다.
change(
  "ios/CameraViewModule.swift",
  "let cameraEvents = [",
  'let cameraEvents = ["onCookiiDiagnostics", ',
);
if (
  !fs
    .readFileSync(path.join(root, "ios/Current/CameraView.swift"), "utf8")
    .includes("private func traceCameraStart(")
)
  change(
    "ios/Current/CameraView.swift",
    "  func record(options: CameraRecordingOptions, promise: Promise) async {",
    `  let onCookiiDiagnostics = EventDispatcher()

  private func traceCameraStart(_ output: AVCaptureMovieFileOutput) {
    let start = ProcessInfo.processInfo.systemUptime
    for index in 0...60 {
      sessionQueue.asyncAfter(deadline: .now() + Double(index) / 30) { [weak self, weak output] in
        guard let self, let output, let d = self.sessionManager.currentDevice else { return }
        let lens = d.activePrimaryConstituent ?? d
        let gains = lens.deviceWhiteBalanceGains
        let ms = Int((ProcessInfo.processInfo.systemUptime - start) * 1000)
        let sample: [String: Any] = [
          "ms": ms, "lens": lens.deviceType.rawValue, "zoom": Double(d.videoZoomFactor),
          "rgb": [gains.redGain, gains.greenGain, gains.blueGain].map { Double($0) },
          "wb": lens.isAdjustingWhiteBalance, "ae": lens.isAdjustingExposure,
          "iso": Double(lens.iso), "exposure": lens.exposureDuration.seconds * 1000,
          "torch": d.isTorchActive, "hdr": lens.isVideoHDREnabled,
          "recording": output.isRecording, "running": self.sessionManager.session.isRunning
        ]
        self.onCookiiDiagnostics(sample)
      }
    }
  }

  func record(options: CameraRecordingOptions, promise: Promise) async {`,
  );
change(
  "ios/Current/CameraView.swift",
  "      promise.reject(CameraOutputNotReadyException())\n      return\n    }\n    if videoFileOutput.isPrimaryConstituentDeviceSwitchingBehaviorForRecordingEnabled {",
  "      promise.reject(CameraOutputNotReadyException())\n      return\n    }\n    if _isDebugAssertConfiguration() { traceCameraStart(videoFileOutput) }\n    if videoFileOutput.isPrimaryConstituentDeviceSwitchingBehaviorForRecordingEnabled {",
);
for (const [file, source] of files) fs.writeFileSync(file, source);
