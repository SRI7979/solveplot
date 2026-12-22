import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

type State = { error?: string; message?: string };
type Fixture = {
  user: { id: string } | null;
  error: unknown;
  throws: boolean;
  writes: unknown[];
  revalidations: string[];
};
let fixture: Fixture;
let updateProfileName: (previous: State, form: FormData) => Promise<State>;
let updatePassword: (previous: State, form: FormData) => Promise<State>;

before(async () => {
  const directory = await mkdtemp(join(tmpdir(), "solveplot-account-settings-"));
  after(() => rm(directory, { recursive: true, force: true }));
  const outfile = join(directory, "actions.mjs");
  await build({
    stdin: {
      contents: `export {updateProfileName} from './src/app/profile/actions';
export {updatePassword} from './src/app/settings/actions';
export {fixture} from 'test-settings-fixture';`,
      resolveDir: process.cwd(), loader: "ts",
    },
    bundle: true, platform: "node", format: "esm", outfile,
    plugins: [{ name: "settings-boundaries", setup(builder) {
      builder.onResolve({ filter: /^(test-settings-fixture|next\/cache|@\/lib\/(auth|supabase\/server))$/ }, () => ({ path: "fixture", namespace: "mock" }));
      builder.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ loader: "js", contents: `
export const fixture = { user: {id:'fixture-user'}, error:null, throws:false, writes:[], revalidations:[] };
export const getCurrentUser = async () => fixture.user;
export const revalidatePath = (path) => fixture.revalidations.push(path);
export const createClient = async () => ({auth:{updateUser:async input=>{
  fixture.writes.push(input);
  if(fixture.throws) throw Error('private provider error');
  return {error:fixture.error};
}}});` }));
    } }],
  });
  ({ fixture, updateProfileName, updatePassword } = await import(pathToFileURL(outfile).href));
});

function reset() {
  fixture.user = { id: "fixture-user" };
  fixture.error = null; fixture.throws = false;
  fixture.writes = []; fixture.revalidations = [];
}
function form(values: Record<string, string>) {
  const result = new FormData();
  for (const [name, value] of Object.entries(values)) result.set(name, value);
  return result;
}

test("profile names preserve emoji, joined Unicode, and non-Latin names", async () => {
  for (const name of ["Maya 🧑🏽‍🚀", "李明 🌟", "Zoë e\u0301 📚"]) {
    reset();
    const state = await updateProfileName({}, form({ name: `  ${name}  ` }));
    assert.equal(state.message, "Profile updated.");
    assert.deepEqual(fixture.writes, [{ data: { full_name: name, name } }]);
    assert.deepEqual(fixture.revalidations, ["/"]);
  }
});

test("account updates reject missing sessions and invalid input before writing", async () => {
  reset(); fixture.user = null;
  assert.ok((await updateProfileName({}, form({ name: "Student" }))).error);
  assert.ok((await updatePassword({}, form({ password: "Valid-password-1!", confirmation: "Valid-password-1!" }))).error);
  assert.deepEqual(fixture.writes, []);
  for (const name of ["", "  ", "x".repeat(81)]) {
    reset();
    assert.ok((await updateProfileName({}, form({ name }))).error);
    assert.deepEqual(fixture.writes, []);
  }
  for (const values of [{ password: "short", confirmation: "short" }, { password: "Valid-password-1!", confirmation: "Different-password-1!" }]) {
    reset();
    assert.ok((await updatePassword({}, form(values))).error);
    assert.deepEqual(fixture.writes, []);
  }
});

test("provider refusal and network errors return safe errors without claiming success", async () => {
  for (const throws of [false, true]) {
    for (const action of ["profile", "password"] as const) {
      reset(); fixture.throws = throws; fixture.error = { message: "private provider error" };
      const state = action === "profile"
        ? await updateProfileName({}, form({ name: "Student 🧑🏽‍🚀" }))
        : await updatePassword({}, form({ password: "Example-password-1!", confirmation: "Example-password-1!" }));
      assert.ok(state.error);
      assert.equal(state.message, undefined);
      assert.doesNotMatch(JSON.stringify(state), /private|Example-password/);
      assert.deepEqual(fixture.revalidations, []);
    }
  }
});
