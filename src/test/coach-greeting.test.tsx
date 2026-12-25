import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CoachGreeting } from "@/components/fitstake-coach-greeting";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Ringo greeting", () => {
  it("greets by name then keeps Ask Ringo visible and opens chat", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
    const onAsk = vi.fn();
    render(<CoachGreeting name="Praneeth" ready hidden={false} onAsk={onAsk} />);
    expect(screen.getByText("Hi, Praneeth!")).toBeVisible();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText("Ask Ringo")).toBeVisible();
    act(() => vi.advanceTimersByTime(60000));
    fireEvent.click(screen.getByRole("button", { name: "Ask Ringo" }));
    expect(onAsk).toHaveBeenCalledOnce();
  });

  it("waits for the profile before starting the greeting timer", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
    const { rerender } = render(
      <CoachGreeting name={undefined} ready={false} hidden={false} onAsk={vi.fn()} />,
    );
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByText("Hi there!")).toBeVisible();
    rerender(<CoachGreeting name="Praneeth" ready hidden={false} onAsk={vi.fn()} />);
    expect(screen.getByText("Hi, Praneeth!")).toBeVisible();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText("Ask Ringo")).toBeVisible();
  });

  it("allows manual advance without auto-changing for reduced motion", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    render(<CoachGreeting name={undefined} ready hidden={false} onAsk={vi.fn()} />);
    act(() => vi.advanceTimersByTime(10000));
    fireEvent.click(screen.getByRole("button", { name: "Show Ask Ringo" }));
    expect(screen.getByText("Ask Ringo")).toBeVisible();
  });
});
