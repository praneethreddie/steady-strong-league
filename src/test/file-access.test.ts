import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs the real storage rules against an in-memory Postgres. The supporting
// tables deliberately have no row-level security, so the storage rules must
// restrict access on their own.
const athlete = "00000000-0000-0000-0000-000000000001";
const stranger = "00000000-0000-0000-0000-000000000002";
const gymOwner = "00000000-0000-0000-0000-000000000003";
const otherOwner = "00000000-0000-0000-0000-000000000004";
const admin = "00000000-0000-0000-0000-000000000005";

const evidence = `attendance-evidence/${athlete}/entry.jpg`;
const avatar = `avatars/${athlete}/me.jpg`;

const db = new PGlite();

async function visibleTo(user: string) {
  await db.exec(`set role authenticated; set test.uid = '${user}';`);
  const { rows } = await db.query<{ file: string }>(
    "select bucket_id || '/' || name as file from storage.objects order by 1",
  );
  await db.exec("reset role;");
  return rows.map((row) => row.file);
}

beforeAll(async () => {
  await db.exec(`
    create role authenticated;
    create schema auth;
    create schema storage;
    create function auth.uid() returns uuid language sql stable
      as $$ select current_setting('test.uid')::uuid $$;
    create function storage.foldername(name text) returns text[] language sql immutable
      as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
    create table storage.objects (bucket_id text, name text);
    create table public.user_roles (user_id uuid, role text);
    create table public.gyms (id int, owner_id uuid, name text);
    create table public.attendance_sessions (id int, gym_id int);
    create table public.attendance_evidence (session_id int, user_id uuid, photo_path text);
    create function public.has_role(uid uuid, r text) returns boolean language sql stable security definer
      as $$ select exists(select 1 from public.user_roles where user_id = uid and role = r) $$;
    grant usage on schema auth, storage, public to authenticated;
    grant select on all tables in schema storage, public to authenticated;
    alter table storage.objects enable row level security;
    create policy private_read on storage.objects for select to authenticated using (false);

    insert into public.user_roles values
      ('${gymOwner}', 'gym_owner'), ('${otherOwner}', 'gym_owner'), ('${admin}', 'admin');
    insert into public.gyms values (1, '${gymOwner}', 'A'), (2, '${otherOwner}', 'B');
    insert into public.attendance_sessions values (1, 1);
    insert into public.attendance_evidence values (1, '${athlete}', '${athlete}/entry.jpg');
    insert into storage.objects values
      ('attendance-evidence', '${athlete}/entry.jpg'),
      ('avatars', '${athlete}/me.jpg');
  `);
  await db.exec(
    readFileSync(resolve("drizzle/migrations/0006_scope_private_file_reads.sql"), "utf8"),
  );
});

afterAll(() => db.close());

describe("private file access", () => {
  it("lets athletes open their own photos", async () => {
    expect(await visibleTo(athlete)).toEqual([evidence, avatar]);
  });

  it("hides another athlete's photos", async () => {
    expect(await visibleTo(stranger)).toEqual([]);
  });

  it("lets the owner of the visited gym see attendance evidence only", async () => {
    expect(await visibleTo(gymOwner)).toEqual([evidence]);
  });

  it("hides evidence from owners of other gyms", async () => {
    expect(await visibleTo(otherOwner)).toEqual([]);
  });

  it("lets administrators review attendance evidence only", async () => {
    expect(await visibleTo(admin)).toEqual([evidence]);
  });
});
