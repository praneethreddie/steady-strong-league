import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { speakText } from "@/lib/sarvam.functions";

export function useCoachVoice(requestPermission: () => Promise<boolean>) {
  const speak = useServerFn(speakText);
  const player = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<string, string>());
  const request = useRef(0);
  const [active, setActive] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(
    () => () => {
      request.current++;
      player.current?.pause();
    },
    [],
  );

  const listen = async (id: string, content: string, language: string) => {
    if (pending) return;
    if (active === id) {
      request.current++;
      player.current?.pause();
      setActive(null);
      return;
    }
    if (!(await requestPermission())) return;
    const current = ++request.current;
    player.current?.pause();
    setActive(null);
    setPending(id);
    try {
      const key = `${id}:${language}`;
      let source = cache.current.get(key);
      if (!source) {
        const result = await speak({
          data: { text: content.slice(0, 2000), language: language as "en-IN", consent: true },
        });
        if (current !== request.current) return;
        if (result.setupRequired) throw new Error("Speech playback requires Sarvam setup.");
        if (!result.audio) throw new Error("Sarvam returned no audio. Please try Listen again.");
        source = `data:audio/wav;base64,${result.audio}`;
        cache.current.set(key, source);
      }
      if (current !== request.current || !player.current) return;
      player.current.src = source;
      await player.current.play();
      if (current === request.current) setActive(id);
    } catch (error) {
      if (current !== request.current) return;
      setActive(null);
      toast.error(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Your browser paused playback. Tap Listen again to hear Ringo."
          : error instanceof Error
            ? error.message
            : "Playback unavailable. Please try again.",
      );
    } finally {
      if (current === request.current) setPending(null);
    }
  };

  const stop = () => {
    request.current++;
    player.current?.pause();
    setActive(null);
    setPending(null);
  };

  return {
    active,
    pending,
    listen,
    stop,
    player: (
      <audio
        ref={player}
        hidden
        controlsList="nodownload"
        onEnded={() => setActive(null)}
        onError={() => {
          setActive(null);
          cache.current.clear();
          toast.error("The Sarvam recording could not play. Please try Listen again.");
        }}
      />
    ),
  };
}
