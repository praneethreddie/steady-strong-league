import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Maximize2, X } from "lucide-react";
import companion from "@/assets/gorilla-companion.asset.json";
import { CoachPage } from "./fitstake-coach";
import { CoachGreeting } from "./fitstake-coach-greeting";
import { useFitStake } from "./fitstake-provider";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export function CoachWidget() {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const { data, user, ready, loadFailed } = useFitStake();
  const firstName = data?.profile.display_name.trim().split(/\s+/)[0];
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) setOpened(true);
      }}
    >
      <div className="coach-companion">
        <CoachGreeting
          name={firstName}
          ready={ready && (!user || !!data || loadFailed)}
          hidden={open}
          onAsk={() => {
            setOpen(true);
            setOpened(true);
          }}
        />
        <PopoverTrigger asChild>
          <button type="button" className="coach-launcher" aria-label="Open fitness coach">
            <img src={companion.url} width={58} height={72} alt="" />
          </button>
        </PopoverTrigger>
      </div>
      {opened && (
        <PopoverContent
          forceMount
          side="top"
          align="end"
          sideOffset={12}
          className="coach-widget"
          role="dialog"
          aria-label="Fitness coach chat"
          hidden={!open}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            // Nested language/info sheets and sign-in dialogs should not close the chat.
            if (
              event.target instanceof Element &&
              event.target.closest('[role="dialog"], [role="listbox"]')
            ) {
              event.preventDefault();
            }
          }}
        >
          <div className="coach-widget-toolbar">
            <span>Ringo · Fitness companion</span>
            <Link to="/coach" className="icon-button" aria-label="Open full coach page">
              <Maximize2 size={18} />
            </Link>
            <button
              type="button"
              className="icon-button"
              aria-label="Close fitness coach"
              onClick={() => setOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <CoachPage embedded visible={open} />
        </PopoverContent>
      )}
    </Popover>
  );
}
