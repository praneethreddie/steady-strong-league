import { ShieldCheck } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { useFitStake } from "./fitstake-provider";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";

export function SarvamPermission() {
  return (
    <div className="sarvam-permission">
      <div className="sarvam-credit">
        <ShieldCheck size={15} />
        <strong>Powered by Sarvam</strong>
      </div>
    </div>
  );
}

export function useSarvamPermission() {
  const ws = useFitStake();
  const [open, setOpen] = useState(false);
  const resolve = useRef<((allowed: boolean) => void) | null>(null);
  useEffect(() => () => resolve.current?.(false), []);
  const finish = (allowed: boolean) => {
    if (allowed) ws.setSarvamConsent(true);
    resolve.current?.(allowed);
    resolve.current = null;
    setOpen(false);
  };
  return {
    requestPermission: () => {
      if (ws.sarvamConsent) return Promise.resolve(true);
      if (resolve.current) return Promise.resolve(false);
      setOpen(true);
      return new Promise<boolean>((done) => {
        resolve.current = done;
      });
    },
    permissionDialog: (
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) finish(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Before your first AI request</DialogTitle>
            <DialogDescription>
              Ringo and meal extraction use Sarvam. Your messages, voice recordings, meal
              descriptions and fitness progress, including your workout plan and completion checks,
              can be sent to Sarvam. Photos and detailed GPS are excluded. Nothing is sent until you
              continue.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={() => finish(true)}>Continue with Sarvam</Button>
          <Button variant="outline" onClick={() => finish(false)}>
            Not now
          </Button>
        </DialogContent>
      </Dialog>
    ),
  };
}
