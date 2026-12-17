import { useEffect, useState } from "react";
import { api } from "../api";
import { disablePush, enablePush, pushSupported, restorePush } from "../push";
import { Icon } from "./Icon";

export const NotificationToggle = ({ onNotice }: { onNotice: (notice: string) => void }) => {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    api.pushKey().then(
      (result) => setPublicKey(result.publicKey),
      () => setPublicKey(null),
    );
    restorePush().then(setEnabled, () => setEnabled(false));
  }, []);

  const toggle = async () => {
    try {
      if (enabled) {
        await disablePush();
        setEnabled(false);
        return onNotice("Notifications are off on this device");
      }
      if (!publicKey) return onNotice("Notifications are not configured on the server");
      if (!pushSupported()) return onNotice("On iPhone or iPad, add BooMail to the Home Screen and open it from there");
      await enablePush(publicKey);
      setEnabled(true);
      onNotice("Notifications are on for this device");
    } catch (cause) {
      onNotice(cause instanceof Error ? cause.message : "Could not change notifications");
    }
  };

  return (
    <button
      aria-label="Notifications"
      aria-pressed={enabled}
      title={enabled ? "Turn notifications off" : "Turn notifications on"}
      className={`ghost ${enabled ? "border-white/60 text-white" : ""}`}
      onClick={() => void toggle()}
    >
      <Icon name="bell" filled={enabled} />
    </button>
  );
};
