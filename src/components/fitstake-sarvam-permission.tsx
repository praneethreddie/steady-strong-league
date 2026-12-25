import { ShieldCheck } from "lucide-react";
import { useFitStake } from "./fitstake-provider";

export function SarvamPermission() {
  const ws = useFitStake();
  return (
    <div className="sarvam-permission">
      <div className="sarvam-credit">
        <ShieldCheck size={15} />
        <strong>Powered by Sarvam</strong>
        <button type="button" onClick={() => ws.setSarvamConsent(!ws.sarvamConsent)}>
          {ws.sarvamConsent ? "Turn off AI" : "Enable AI"}
        </button>
      </div>
      <p>
        {ws.sarvamConsent ? "AI enabled for this session. " : "Enable AI to share "}
        {ws.sarvamConsent ? "Requests can send your " : "your "}
        messages, voice recordings, meal descriptions and fitness progress to Sarvam. Photos and
        detailed GPS are excluded. You can turn AI off anytime.
      </p>
    </div>
  );
}
