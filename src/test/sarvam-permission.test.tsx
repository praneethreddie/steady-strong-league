import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SarvamPermission, useSarvamPermission } from "@/components/fitstake-sarvam-permission";

const state = vi.hoisted(() => ({ sarvamConsent: false, setSarvamConsent: vi.fn() }));
vi.mock("@/components/fitstake-provider", () => ({ useFitStake: () => state }));
afterEach(() => {
  cleanup();
  state.setSarvamConsent.mockClear();
});

function PermissionHarness() {
  const { requestPermission, permissionDialog } = useSarvamPermission();
  return (
    <>
      <button onClick={() => void requestPermission()}>Request AI</button>
      {permissionDialog}
    </>
  );
}

describe("Sarvam first-use permission", () => {
  it("shows attribution without granting permission or adding AI switches", () => {
    state.sarvamConsent = false;
    render(<SarvamPermission />);
    expect(state.setSarvamConsent).not.toHaveBeenCalled();
    expect(screen.getByText("Powered by Sarvam")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("grants session permission only after first-use confirmation", () => {
    state.sarvamConsent = false;
    render(<PermissionHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Request AI" }));
    expect(state.setSarvamConsent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue with Sarvam" }));
    expect(state.setSarvamConsent).toHaveBeenCalledWith(true);
  });
  it("does not grant permission when the user declines", () => {
    state.sarvamConsent = false;
    render(<PermissionHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Request AI" }));
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(state.setSarvamConsent).not.toHaveBeenCalled();
  });
});
