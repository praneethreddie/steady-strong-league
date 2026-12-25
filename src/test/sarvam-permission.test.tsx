import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SarvamPermission } from "@/components/fitstake-sarvam-permission";

const state = vi.hoisted(() => ({ sarvamConsent: false, setSarvamConsent: vi.fn() }));
vi.mock("@/components/fitstake-provider", () => ({ useFitStake: () => state }));
afterEach(() => {
  cleanup();
  state.setSarvamConsent.mockClear();
});

describe("Sarvam permission control", () => {
  it("requires explicit enablement rather than granting permission on render", () => {
    state.sarvamConsent = false;
    render(<SarvamPermission />);
    expect(state.setSarvamConsent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Enable AI" }));
    expect(state.setSarvamConsent).toHaveBeenCalledWith(true);
  });
  it("allows the user to withdraw permission", () => {
    state.sarvamConsent = true;
    render(<SarvamPermission />);
    fireEvent.click(screen.getByRole("button", { name: "Turn off AI" }));
    expect(state.setSarvamConsent).toHaveBeenCalledWith(false);
  });
});
