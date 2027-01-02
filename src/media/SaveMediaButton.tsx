import { useState } from "react";
import { Linking, View } from "react-native";
import { ActionButton } from "../components/ActionButton";
import { NoticeDialog } from "../components/NoticeDialog";
import { strings } from "../strings";
import { saveMedia, type SaveRequest, type SaveResult } from "./saveMedia";

export function SaveMediaButton({ request }: { request: SaveRequest }) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<SaveResult | "settingsFailed" | null>(
    null,
  );
  const copy = strings.save;
  async function save() {
    setResult(null);
    setSaving(true);
    const outcome = await saveMedia(request);
    setSaving(false);
    if (outcome !== "busy") setResult(outcome);
  }
  function openSettings() {
    setResult(null);
    Linking.openSettings().catch(() => setResult("settingsFailed"));
  }
  const denied = result === "permissionDenied";
  const retry =
    result === "downloadFailed" ||
    result === "serverFailed" ||
    result === "saveFailed";
  return (
    <View style={{ flexDirection: "row" }}>
      <ActionButton
        disabled={saving}
        label={saving ? strings.camera.saving : copy.button}
        onPress={save}
      />
      {result && result !== "busy" && (
        <NoticeDialog
          visible
          title={result === "saved" ? copy.saved : copy.failed}
          message={
            result === "saved"
              ? undefined
              : result === "settingsFailed"
                ? strings.media.settingsHint
                : copy[result]
          }
          onClose={() => setResult(null)}
          onSettings={denied ? openSettings : undefined}
          action={retry ? { label: copy.retry, onPress: save } : undefined}
        />
      )}
    </View>
  );
}
