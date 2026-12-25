import { RingoCallScreen, useRingoCall } from "@/components/fitstake-voice-call";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
  transcribe: vi.fn(),
  speak: vi.fn(),
  permission: vi.fn(),
  microphone: vi.fn(),
  stopTrack: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/sarvam.functions", () => ({
  sendCoachMessage: mocks.send,
  transcribeSpeech: mocks.transcribe,
  speakText: mocks.speak,
}));
vi.mock("@/components/fitstake-sarvam-permission", () => ({ SarvamPermission: () => null }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

let talking = false;
class FakeContext {
  destination = {};
  resume = () => Promise.resolve();
  close = () => Promise.resolve();
  decodeAudioData = () => Promise.resolve({});
  createMediaStreamSource = () => ({ connect: () => {} });
  createAnalyser = () => ({
    fftSize: 32,
    getByteTimeDomainData: (samples: Uint8Array) => samples.fill(talking ? 170 : 128),
  });
  createBufferSource() {
    const source = {
      onended: null as null | (() => void),
      connect: () => {},
      start: () => setTimeout(() => source.onended?.(), 500),
      stop: () => source.onended?.(),
    };
    return source;
  }
}
class FakeRecorder {
  static isTypeSupported = () => true;
  state = "inactive";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["voice"]) });
    this.onstop?.();
  }
}

function Harness() {
  const call = useRingoCall({ requestPermission: mocks.permission, onTurn: () => {} });
  return (
    <>
      <button onClick={() => void call.start("te-IN")}>Talk to Ringo</button>
      <RingoCallScreen call={call} />
    </>
  );
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  talking = false;
  vi.useFakeTimers();
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: mocks.microphone } });
  mocks.microphone.mockResolvedValue({ getTracks: () => [{ stop: mocks.stopTrack }] });
  mocks.speak.mockResolvedValue({ setupRequired: false, audio: "UklGRg==" });
  mocks.transcribe.mockResolvedValue({ setupRequired: false, text: "How many days are left?" });
  mocks.send.mockResolvedValue({ setupRequired: false, response: "**Five** days left." });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("Talk to Ringo", () => {
  it("replies aloud after the member pauses, listens again, and releases the mic on End", async () => {
    mocks.permission.mockResolvedValue(true);
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Talk to Ringo" }));
    await wait(600); // greeting plays
    expect(screen.getByRole("heading", { name: "Listening…" })).toBeInTheDocument();

    talking = true;
    await wait(800);
    expect(mocks.transcribe).not.toHaveBeenCalled();
    talking = false;
    await wait(1400);
    await vi.waitFor(() => expect(mocks.speak).toHaveBeenCalledTimes(2));

    expect(mocks.send).toHaveBeenCalledWith({
      data: { text: "How many days are left?", language: "te-IN", consent: true, spoken: true },
    });
    expect(mocks.speak).toHaveBeenLastCalledWith({
      data: { text: "Five days left.", language: "te-IN", consent: true },
    });
    await wait(600); // the answer finishes playing
    expect(screen.getByRole("heading", { name: "Listening…" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "End conversation" }));
    expect(mocks.stopTrack).toHaveBeenCalled();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("never opens the microphone or contacts Sarvam without permission", async () => {
    mocks.permission.mockResolvedValue(false);
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Talk to Ringo" }));
    await wait(100);
    expect(mocks.microphone).not.toHaveBeenCalled();
    expect(mocks.speak).not.toHaveBeenCalled();
  });

  it("releases the microphone after a minute of quiet", async () => {
    mocks.permission.mockResolvedValue(true);
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Talk to Ringo" }));
    await wait(68000);
    expect(mocks.stopTrack).toHaveBeenCalled();
    expect(mocks.transcribe).not.toHaveBeenCalled();
  });
});
