import AVFoundation
import ExpoModulesCore

public final class CookiiVideoModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CookiiVideo")
    AsyncFunction("exportMP4") { (uri: String, promise: Promise) in
      guard let input = URL(string: uri), input.isFileURL,
            input.pathExtension.lowercased() == "mov",
            input.resolvingSymlinksInPath().path.hasPrefix(FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].resolvingSymlinksInPath().path + "/"),
            let session = AVAssetExportSession(asset: AVURLAsset(url: input), presetName: AVAssetExportPresetPassthrough),
            session.supportedFileTypes.contains(.mp4) else {
        promise.reject("EXPORT_UNAVAILABLE", "MP4 내보내기를 시작하지 못했어요.")
        return
      }
      let output = input.deletingLastPathComponent().appendingPathComponent(UUID().uuidString + ".mp4")
      // 녹화 종료 시 마지막 프레임이나 오디오가 30초를 넘으면 초과 구간만 제외한다.
      let limit = CMTime(seconds: 30, preferredTimescale: 600)
      if CMTimeCompare(session.asset.duration, limit) > 0 {
        session.timeRange = CMTimeRange(start: .zero, duration: limit)
      }
      session.outputURL = output
      session.outputFileType = .mp4
      session.shouldOptimizeForNetworkUse = true
      session.exportAsynchronously {
        if session.status == .completed {
          try? FileManager.default.removeItem(at: input)
          promise.resolve(output.absoluteString)
        } else {
          try? FileManager.default.removeItem(at: output)
          promise.reject("EXPORT_FAILED", "영상을 MP4로 저장하지 못했어요.")
        }
      }
    }
  }
}
