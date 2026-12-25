import { describe, it, expect } from "vitest";
import {
  distanceMeters,
  validateVisit,
  distributePool,
  rankScores,
  scheduleStreak,
  canJoinLeague,
  nutritionForServings,
} from "../lib/fitness";
describe("FitStake rules", () => {
  const valid = {
    entry: true,
    exit: true,
    accuracy: 20,
    distance: 10,
    radius: 150,
    elapsedMinutes: 30,
    minimumMinutes: 30,
  };
  it("never verifies an entry photo alone", () =>
    expect(validateVisit({ ...valid, exit: false })).not.toBe("verified"));
  it("requires minimum duration", () =>
    expect(validateVisit({ ...valid, elapsedMinutes: 29 })).not.toBe("verified"));
  it("rejects inaccurate GPS", () =>
    expect(validateVisit({ ...valid, accuracy: 101 })).not.toBe("verified"));
  it("rejects outside geofence", () =>
    expect(validateVisit({ ...valid, distance: 151 })).not.toBe("verified"));
  it("accepts dual evidence inside geofence after duration", () =>
    expect(validateVisit(valid)).toBe("verified"));
  it("calculates Haversine distance", () =>
    expect(distanceMeters(0, 0, 0, 1)).toBeCloseTo(111194.93, 1));
  it("splits the brief reward pool among eight finishers", () =>
    expect(
      distributePool(
        100000,
        Array.from({ length: 10 }, (_, i) => ({
          id: String(i),
          score: i < 8 ? 1 : 0.5,
          qualified: i < 8,
        })),
      ).map((r) => r.amount),
    ).toEqual(Array(8).fill(12500)));
  it("gives a unique consistency leader the fallback pool", () =>
    expect(
      distributePool(100000, [
        { id: "a", score: 0.8, qualified: false },
        { id: "b", score: 0.6, qualified: false },
      ]),
    ).toEqual([{ id: "a", amount: 100000 }]));
  it("splits a fallback tie", () =>
    expect(
      distributePool(100000, [
        { id: "a", score: 0.8, qualified: false },
        { id: "b", score: 0.8, qualified: false },
      ]),
    ).toEqual([
      { id: "a", amount: 50000 },
      { id: "b", amount: 50000 },
    ]));
  it("splits all-zero ties and preserves paise", () =>
    expect(
      distributePool(101, [
        { id: "a", score: 0, qualified: false },
        { id: "b", score: 0, qualified: false },
      ]),
    ).toEqual([
      { id: "a", amount: 51 },
      { id: "b", amount: 50 },
    ]));
  it("does not invent rewards when everyone qualifies", () =>
    expect(distributePool(0, [{ id: "a", score: 1, qualified: true }])[0]?.amount).toBe(0));
  it("gives equal results equal rank", () => expect(rankScores([1, 1, 0.5])).toEqual([1, 1, 3]));
  it("rejects a third 1v1 participant", () =>
    expect(
      canJoinLeague({
        status: "open",
        members: 2,
        capacity: 3,
        format: "1v1",
        balance: 50000,
        deposit: 50000,
        gymMember: true,
      }),
    ).toBe(false));
  it("rejects insufficient demo balance", () =>
    expect(
      canJoinLeague({
        status: "open",
        members: 0,
        capacity: 20,
        format: "public",
        balance: 49999,
        deposit: 50000,
        gymMember: true,
      }),
    ).toBe(false));
  it("requires approved gym membership", () =>
    expect(
      canJoinLeague({
        status: "open",
        members: 0,
        capacity: 20,
        format: "gym",
        balance: 50000,
        deposit: 50000,
        gymMember: false,
      }),
    ).toBe(false));
  it("computes nutrients from serving quantities", () =>
    expect(nutritionForServings({ protein: 6.3, calories: 78 }, 2)).toEqual({
      protein: 12.6,
      calories: 156,
    }));
  it("rest days do not break streaks", () =>
    expect(
      scheduleStreak([
        { scheduled: true, verified: true },
        { scheduled: false, verified: false },
        { scheduled: true, verified: true },
      ]),
    ).toBe(2));
});
