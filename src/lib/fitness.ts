export const languages = [
  { code: "en-IN", name: "English" },
  { code: "te-IN", name: "తెలుగు" },
  { code: "hi-IN", name: "हिन्दी" },
  { code: "ta-IN", name: "தமிழ்" },
  { code: "kn-IN", name: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "മലയാളം" },
];
export function rupees(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 ? 2 : 0,
  }).format(paise / 100);
}
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export function validateVisit(input: {
  entry: boolean;
  exit: boolean;
  accuracy: number;
  distance: number;
  radius: number;
  elapsedMinutes: number;
  minimumMinutes: number;
}) {
  if (!input.entry || !input.exit) return "Both entry and exit evidence are required";
  if (input.accuracy > 100) return "GPS accuracy is too low";
  if (input.distance > input.radius) return "Outside the gym geofence";
  if (input.elapsedMinutes < input.minimumMinutes) return "Minimum session duration not reached";
  return "verified";
}
export function distributePool(
  pool: number,
  participants: { id: string; score: number; qualified: boolean }[],
) {
  const qualified = participants.filter((p) => p.qualified);
  const best = Math.max(0, ...participants.map((p) => p.score));
  const winners = (
    qualified.length ? qualified : participants.filter((p) => p.score === best)
  ).sort((a, b) => a.id.localeCompare(b.id));
  return winners.map((p, i) => ({
    id: p.id,
    amount: Math.floor(pool / winners.length) + (i < pool % winners.length ? 1 : 0),
  }));
}
export function rankScores(scores: number[]) {
  return scores.map((s) => 1 + scores.filter((other) => other > s).length);
}
export function scheduleStreak(days: { scheduled: boolean; verified: boolean }[]) {
  let streak = 0;
  for (const day of [...days].reverse()) {
    if (!day.scheduled) continue;
    if (!day.verified) break;
    streak++;
  }
  return streak;
}
export function canJoinLeague(input: {
  status: string;
  members: number;
  capacity: number;
  format: string;
  balance: number;
  deposit: number;
  gymMember: boolean;
}) {
  return (
    input.status === "open" &&
    input.members < input.capacity &&
    (input.format !== "1v1" || input.members < 2) &&
    input.balance >= input.deposit &&
    (input.format !== "gym" || input.gymMember)
  );
}
export function nutritionForServings(
  food: { protein: number; calories: number },
  servings: number,
) {
  return { protein: food.protein * servings, calories: food.calories * servings };
}
