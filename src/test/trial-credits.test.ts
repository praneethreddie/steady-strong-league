import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const db = new PGlite();
const uid = "00000000-0000-0000-0000-000000000001";
const request = "00000000-0000-0000-0000-000000000002";
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create table public.profiles(id uuid primary key);
    create table public.wallet_transactions(user_id uuid, amount_paise integer, kind text, description text, reference text unique);
    insert into public.profiles values ('${uid}');`);
  await db.exec(readFileSync("drizzle/migrations/0007_simulated_trial_credits.sql", "utf8"));
});
afterAll(() => db.close());
it("adds challenge credits as simulated trial money and safely retries", async () => {
  await db.exec(`set test.uid='${uid}'; set role authenticated;
    select public.add_trial_credits(50000,'${request}');
    select public.add_trial_credits(50000,'${request}'); reset role;`);
  const { rows } = await db.query("select user_id,amount_paise,kind,description from public.wallet_transactions");
  expect(rows).toEqual([{ user_id: uid, amount_paise: 50000, kind: "demo_credit", description: "Simulated trial credits · no real payment" }]);
});
it("requires sign-in before adding credits", async () => {
  await db.exec("set test.uid='';");
  await expect(db.query(`select public.add_trial_credits(50000,'${request}')`)).rejects.toThrow("Sign in required");
});
it("rejects invalid simulated amounts", async () => {
  await db.exec(`set test.uid='${uid}';`);
  await expect(db.query(`select public.add_trial_credits(-50000,'${request}')`)).rejects.toThrow("valid simulated credit amount");
});