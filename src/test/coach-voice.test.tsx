import { useCoachVoice } from "@/components/fitstake-coach-voice";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ speak: vi.fn(), error: vi.fn(), permission: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.speak }));
vi.mock("@/lib/sarvam.functions", () => ({ speakText: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));

function Harness() {
  const voice = useCoachVoice(mocks.permission);
  return (
    <>
      <button
        disabled={voice.pending !== null}
        onClick={() => void voice.listen("reply", "Stay consistent!", "te-IN")}
      >
        {voice.pending ? "Preparing voice…" : voice.active ? "Stop" : "Listen"}
      </button>
      {voice.player}
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Ringo Sarvam voice", () => {
  it("plays Sarvam audio in the message language without native controls, then stops and reuses it", async () => {
    mocks.permission.mockResolvedValue(true);
    mocks.speak.mockResolvedValue({ setupRequired: false, audio: "UklGRg==" });
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await screen.findByRole("button", { name: "Stop" });
    expect(mocks.speak).toHaveBeenCalledWith({
      data: { text: "Stay consistent!", language: "te-IN", consent: true },
    });
    const audio = container.querySelector("audio")!;
    expect(audio.src).toBe("data:audio/wav;base64,UklGRg==");
    expect(audio.controls).toBe(false);
    expect(audio.hidden).toBe(true);
    expect(play).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await screen.findByRole("button", { name: "Stop" });
    expect(mocks.speak).toHaveBeenCalledOnce();
    act(() => fireEvent.ended(audio));
    expect(screen.getByRole("button", { name: "Listen" })).toBeInTheDocument();
  });

  it("does not call Sarvam without permission", async () => {
    mocks.permission.mockResolvedValue(false);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await waitFor(() => expect(mocks.permission).toHaveBeenCalled());
    expect(mocks.speak).not.toHaveBeenCalled();
  });

  it("rejects empty provider audio instead of substituting browser speech", async () => {
    mocks.permission.mockResolvedValue(true);
    mocks.speak.mockResolvedValue({ setupRequired: false, audio: "" });
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await waitFor(() =>
      expect(mocks.error).toHaveBeenCalledWith(
        "Sarvam returned no audio. Please try Listen again.",
      ),
    );
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Listen" })).toBeEnabled();
  });
});
