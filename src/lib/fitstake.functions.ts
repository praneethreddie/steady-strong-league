import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicClient } from "./public-workspace.server";
import { setResponseHeader } from "@tanstack/react-start/server";
export const getPublicWorkspace = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = publicClient();
  const [leagues, gyms, foods] = await Promise.all([
    supabase
      .from("leagues")
      .select("*")
      .eq("visibility", "public")
      .neq("status", "draft")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("gyms").select("*").order("name").limit(100),
    supabase.from("food_items").select("*").order("name").limit(100),
  ]);
  if (leagues.error || gyms.error || foods.error)
    throw new Error("Could not load FitStake. Please try again.");
  return { leagues: leagues.data ?? [], gyms: gyms.data ?? [], foods: foods.data ?? [] };
});
export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const db = context.supabase;
    const uid = context.userId;
    const reminder = await db.rpc("refresh_workout_notifications");
    if (reminder.error) throw new Error(reminder.error.message);
    const [
      profile,
      leagues,
      members,
      sessions,
      logs,
      goals,
      wallet,
      notifications,
      roles,
      appeals,
      messages,
      gyms,
      gymMembers,
      stats,
      progress,
    ] = await Promise.all([
      db.from("profiles").select("*").eq("id", uid).single(),
      db.from("leagues").select("*").order("created_at", { ascending: false }).limit(100),
      db.from("league_members").select("*").order("joined_at", { ascending: false }).limit(500),
      db
        .from("attendance_sessions")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(100),
      db
        .from("food_logs")
        .select("*, food_items(*)")
        .order("log_date", { ascending: false })
        .limit(200),
      db.from("nutrition_goals").select("*").eq("user_id", uid).single(),
      db
        .from("wallet_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      db.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
      db.from("user_roles").select("*").eq("user_id", uid),
      db
        .from("attendance_appeals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("coach_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .order("role", { ascending: true })
        .limit(100),
      db.from("gyms").select("*").order("name").limit(100),
      db.from("gym_memberships").select("*").limit(100),
      db.rpc("athlete_summary"),
      db.rpc("athlete_progress"),
    ]);
    const failed = [
      profile,
      leagues,
      members,
      sessions,
      logs,
      goals,
      wallet,
      notifications,
      roles,
      appeals,
      messages,
      gyms,
      gymMembers,
      stats,
      progress,
    ].find((r) => r.error);
    if (failed?.error) throw new Error(failed.error.message);
    return {
      profile: profile.data!,
      leagues: leagues.data ?? [],
      members: members.data ?? [],
      sessions: sessions.data ?? [],
      logs: logs.data ?? [],
      goals: goals.data!,
      wallet: wallet.data ?? [],
      notifications: notifications.data ?? [],
      roles: roles.data ?? [],
      appeals: appeals.data ?? [],
      messages: [...(messages.data ?? [])].reverse(),
      gyms: gyms.data ?? [],
      gymMembers: gymMembers.data ?? [],
      stats: stats.data,
      progress: progress.data,
    };
  });
export const leagueSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    description: z.string().max(1000),
    format: z.enum(["public", "private", "1v1", "gym"]),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    max_members: z.number().int().min(2).max(100),
    deposit_paise: z.number().int().min(0).max(10000000),
    workouts_per_week: z.number().int().min(1).max(7),
    min_minutes: z.number().int().min(1).max(240),
    gym_id: z.string(),
    schedule_days: z.array(z.number().int().min(1).max(7)),
    reward_description: z.string().max(500),
    status: z.enum(["draft", "open"]),
  })
  .refine((v) => v.end_date >= v.start_date, { message: "End date must follow start date" })
  .refine((v) => !v.schedule_days.length || v.schedule_days.length === v.workouts_per_week, {
    message: "Select one scheduled day per required weekly workout",
  });
const profileSchema = z.object({
  display_name: z.string().trim().min(1).max(80),
  language: z.enum(["en-IN", "te-IN", "hi-IN", "ta-IN", "kn-IN", "ml-IN"]),
  experience: z.string().max(30),
  frequency: z.number().int().min(1).max(7),
  goals: z.array(z.string().max(80)).max(10),
  dietary_preferences: z.string().max(500),
  gym_id: z.string().uuid().nullable(),
  height: z.number().min(50).max(300).nullable(),
  weight: z.number().min(10).max(500).nullable(),
  onboarded: z.boolean(),
  notification_enabled: z.boolean(),
});
const mutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("trialCredits"),
    amount: z.union([z.literal(50000), z.literal(100000), z.literal(250000)]),
    request_id: z.string().uuid(),
  }),
  z.object({ action: z.literal("avatar"), path: z.string().min(1).max(300) }),
  z.object({ action: z.literal("profile"), value: profileSchema }),
  z.object({ action: z.literal("createLeague"), value: leagueSchema }),
  z.object({
    action: z.enum(["join", "leave", "publish", "settle", "cancel", "leagueReview"]),
    id: z.string().uuid(),
    code: z.string().max(20).optional(),
  }),
  z.object({
    action: z.literal("logFood"),
    id: z.string().uuid().optional(),
    food_id: z.string().uuid(),
    servings: z.number().positive().max(100),
    meal: z.enum(["Breakfast", "Lunch", "Dinner", "Snacks"]),
    log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({ action: z.literal("deleteFood"), id: z.string().uuid() }),
  z.object({
    action: z.literal("goals"),
    enabled: z.boolean(),
    protein: z.number().min(0).max(500),
    carbs: z.number().min(0).max(1000),
    fat: z.number().min(0).max(300),
    calories: z.number().min(0).max(10000),
  }),
  z.object({ action: z.literal("readNotifications") }),
  z.object({
    action: z.literal("appeal"),
    id: z.string().uuid(),
    message: z.string().trim().min(10).max(1000),
  }),
  z.object({
    action: z.literal("gym"),
    name: z.string().trim().min(3).max(100),
    address: z.string().trim().min(5).max(300),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    radius_m: z.number().int().min(30).max(1000),
  }),
  z.object({
    action: z.literal("editGym"),
    id: z.string().uuid(),
    name: z.string().min(3).max(100),
    address: z.string().min(5).max(300),
    operating_hours: z.string().min(3).max(100),
  }),
  z.object({ action: z.literal("requestMembership"), id: z.string().uuid() }),
  z.object({
    action: z.literal("manageGym"),
    id: z.string().uuid(),
    operation: z.enum(["approve_gym", "approve_member", "reject_member"]),
    member: z.string().uuid().nullable(),
  }),
  z.object({
    action: z.literal("review"),
    id: z.string().uuid(),
    decision: z.enum(["verified", "rejected"]),
    explanation: z.string().min(3).max(1000),
  }),
  z.object({
    action: z.literal("attendance"),
    phase: z.enum(["entry", "exit"]),
    gym_id: z.string().uuid(),
    session_id: z.string().uuid().nullable(),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    accuracy: z.number().min(0).max(100),
    path: z.string().max(300),
    hash: z.string().regex(/^[a-f0-9]{64}$/),
  }),
]);
export type FitMutation = z.infer<typeof mutationSchema>;
export const mutateWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => mutationSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const uid = context.userId;
    let result;
    switch (data.action) {
      case "trialCredits":
        result = await db.rpc("add_trial_credits", {
          amount: data.amount,
          request_id: data.request_id,
        });
        break;
      case "avatar":
        if (!data.path.startsWith(uid + "/")) throw new Error("Invalid private avatar path");
        result = await db.from("profiles").update({ avatar_path: data.path }).eq("id", uid);
        break;
      case "profile":
        result = await db.from("profiles").update(data.value).eq("id", uid);
        break;
      case "createLeague":
        result = await db.rpc("create_league", { payload: data.value });
        break;
      case "join":
        result = await db.rpc("join_league", { lid: data.id, code: data.code ?? "" });
        break;
      case "leave":
        result = await db.rpc("leave_league", { lid: data.id });
        break;
      case "leagueReview":
        result = await db.rpc("set_league_review", { lid: data.id });
        break;
      case "publish":
        result = await db.rpc("publish_league", { lid: data.id });
        break;
      case "settle":
      case "cancel":
        result = await db.rpc("settle_league", { lid: data.id, cancel: data.action === "cancel" });
        break;
      case "logFood": {
        const row = {
          user_id: uid,
          food_id: data.food_id,
          servings: data.servings,
          meal: data.meal,
          log_date: data.log_date,
        };
        result = data.id
          ? await db.from("food_logs").update(row).eq("id", data.id).eq("user_id", uid)
          : await db.from("food_logs").insert(row);
        break;
      }
      case "deleteFood":
        result = await db.from("food_logs").delete().eq("id", data.id).eq("user_id", uid);
        break;
      case "goals": {
        const { action, ...row } = data;
        result = await db.from("nutrition_goals").upsert({ ...row, user_id: uid });
        break;
      }
      case "readNotifications":
        result = await db.from("notifications").update({ read: true }).eq("user_id", uid);
        break;
      case "appeal":
        result = await db
          .from("attendance_appeals")
          .insert({ session_id: data.id, user_id: uid, message: data.message });
        break;
      case "gym": {
        const { action, ...row } = data;
        result = await db.from("gyms").insert({ ...row, owner_id: uid, status: "pending" });
        break;
      }
      case "editGym":
        result = await db.rpc("edit_gym", {
          gid: data.id,
          payload: {
            name: data.name,
            address: data.address,
            operating_hours: data.operating_hours,
          },
        });
        break;
      case "requestMembership":
        result = await db
          .from("gym_memberships")
          .insert({ user_id: uid, gym_id: data.id, status: "requested" });
        break;
      case "manageGym":
        result = await db.rpc("manage_gym", {
          gid: data.id,
          action: data.operation,
          ...(data.member ? { member: data.member } : {}),
        });
        break;
      case "review":
        result = await db.rpc("review_attendance", {
          sid: data.id,
          decision: data.decision,
          explanation: data.explanation,
        });
        break;
      case "attendance": {
        if (!data.path.startsWith(uid + "/")) throw new Error("Invalid evidence owner");
        const photo = await db.storage.from("attendance-evidence").download(data.path);
        if (photo.error || !photo.data) throw new Error("Evidence upload unavailable");
        const bytes = await photo.data.arrayBuffer();
        const header = new Uint8Array(bytes);
        if (bytes.byteLength > 5000000 || header[0] !== 255 || header[1] !== 216)
          throw new Error("Valid JPEG evidence required");
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        const hash = Array.from(new Uint8Array(digest), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        result = await supabaseAdmin.rpc("server_attendance_action", {
          actor: uid,
          phase: data.phase,
          gid: data.gym_id,
          sid: data.session_id ?? "00000000-0000-0000-0000-000000000000",
          lat: data.lat,
          lon: data.lon,
          accuracy: data.accuracy,
          path: data.path,
          hash,
        });
        break;
      }
    }
    if (result.error) throw new Error(result.error.message);
    return { result: result.data };
  });
export const getLeagueScores = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("league_scores", { lid: data.id });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });
export const findInvitation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().trim().min(5).max(20) }).parse(d))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("invited_league", { code: data.code });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
