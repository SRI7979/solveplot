import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

test("Plan management verifies the owner before every lookup, grant and removal", async () => {
  const { outputFiles } = await build({
    stdin: {
      contents:
        "export { manageAccess } from './src/app/settings/admin/actions'; export { fixture } from 'fixture';",
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    platform: "node",
    format: "esm",
    plugins: [
      {
        name: "isolated-accounts",
        setup(builder) {
          builder.onResolve(
            {
              filter:
                /^(fixture|server-only|next\/cache|@\/lib\/supabase\/(admin|server))$/,
            },
            () => ({ path: "fixture", namespace: "mock" }),
          );
          builder.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents: `
          export const fixture = { user: null, error: null, calls: 0, writes: [] };
          export const revalidatePath = () => {};
          export const createClient = () => ({ auth: { getUser: () => ({ data: { user: fixture.user }, error: fixture.error }) } });
          const user = { id: "student", email: "student@example.org", email_confirmed_at: "verified", app_metadata: {} };
          export function createAdminClient() {
            fixture.calls++;
            return { auth: { admin: {
              listUsers: () => ({ data: { users: [user] } }),
              getUserById: () => ({ data: { user } }),
              updateUserById(id, data) {
                fixture.writes.push([id, data]);
                return {};
              }
            } } };
          }
        `,
          }));
        },
      },
    ],
  });
  const { fixture, manageAccess } = await import(
    "data:text/javascript;base64," +
      Buffer.from(outputFiles[0].contents).toString("base64")
  );
  const owner = {
    id: "a51723f8-a849-4d15-b75d-ac2ba9657325",
    email: "srigod007@gmail.com",
    email_confirmed_at: "verified",
  };
  const request = { email: "student@example.org", date: "" };
  for (const user of [
    null,
    { ...owner, id: "other" },
    { ...owner, email: "other@example.org" },
    { ...owner, email_confirmed_at: null },
  ]) {
    fixture.user = user;
    for (const action of ["lookup", "plus", "monthly", "sat", "remove"])
      assert.deepEqual(await manageAccess({ ...request, action }), {
        error: "Access denied.",
      });
  }
  fixture.user = owner;
  fixture.error = "expired session";
  assert.deepEqual(await manageAccess({ ...request, action: "monthly" }), {
    error: "Access denied.",
  });
  assert.equal(fixture.calls, 0);
  fixture.error = null;
  assert.equal(
    (await manageAccess({ ...request, action: "lookup" })).email,
    request.email,
  );
  assert.ok((await manageAccess({ ...request, action: "plus", note: "x".repeat(161) })).error);
  assert.equal(fixture.writes.length, 0);
  for (const action of ["plus", "monthly", "sat", "remove"]) {
    const date = action === "sat" ? "2099-01-01" : "";
    const note = action === "plus" ? undefined : "Good luck!";
    const result = await manageAccess({ ...request, action, date, note: note && "  " + note });
    const unlockId = result.grant?.unlockId;
    if (action !== "remove") assert.match(unlockId, /^[0-9a-f-]{36}$/);
    const grant =
      action === "remove" ? null : { plan: action, date: date || null, unlockId, ...(note && { note }) };
    assert.deepEqual(result, {
      email: request.email,
      grant,
    });
    assert.deepEqual(fixture.writes.pop(), [
      "student",
      { app_metadata: { solveplot_grant: grant } },
    ]);
  }
});
