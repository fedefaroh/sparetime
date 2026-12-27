import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OUTCOME, PROGRAM_CLASS, PROGRAM_CLASSES, accountClass, classifyProgram, decideAccess, hasEntitlement, isPermitted } from "../src/lib/access-policy.js";
import { PAID_IDS } from "../src/lib/paid-catalog.js";
import { resolveProgramIn } from "../src/lib/program-resolve.js";
import { openedFrom, planClose } from "../src/lib/program-history.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const code = (path) => read(path).replace(/^\s*(\/\/|\*|\/\*\*).*$/gm, "");
const block = read("src/lib/program-registry.js").match(/PROGRAM_COMPONENTS = \{([\s\S]*?)\};/)[1];
const registryIds = [...block.matchAll(/^\s*"?([a-z0-9-]+)"?:\s*(\w+),\s*$/gm)].map((m) => m[1]);
const known = (id) => registryIds.includes(id);

const guest = { status: "guest" };
const loading = { status: "loading" };
const failed = { status: "error" };
const pocket = { status: "ready", role: "user", owned: [], preview: false };
const owner = { status: "ready", role: "user", owned: ["mothlight"], preview: false };
const previewer = { status: "ready", role: "user", owned: [], preview: true };
const admin = { status: "ready", role: "admin", owned: [], preview: false };
const decide = (programId, operation, account) => decideAccess({ programId, operation, account, isKnownProgram: known }).outcome;

test("all 26 registered programs have exactly one classification; paid ids match the paid catalog", () => {
  assert.equal(registryIds.length, 26);
  for (const id of registryIds) assert.ok(Object.values(PROGRAM_CLASS).includes(classifyProgram(id, known)), id);
  for (const id of Object.keys(PROGRAM_CLASSES)) assert.ok(known(id), `${id} not registered`);
  const paid = Object.keys(PROGRAM_CLASSES).filter((id) => [PROGRAM_CLASS.RESTRICTED, PROGRAM_CLASS.PREVIEW].includes(PROGRAM_CLASSES[id]));
  assert.deepEqual([...paid].sort(), [...PAID_IDS].sort());
});
test("guests open free programs and Signal Room's free part, never restricted or full content", () => {
  for (const id of ["notes", "camera", "internet", "more-programs", "settings"]) assert.equal(decide(id, "launch", guest), OUTCOME.ALLOWED);
  assert.equal(decide("signal-room", "launch", guest), OUTCOME.PREVIEW);
  assert.equal(decide("signal-room", "full", guest), OUTCOME.AUTH_REQUIRED);
  for (const id of ["mothlight", "photo-booth", "pattern-maker", "last-kick"]) assert.equal(decide(id, "launch", guest), OUTCOME.AUTH_REQUIRED);
  assert.equal(decide("mothlight", "list", guest), OUTCOME.ALLOWED);
});
test("a Pocket account is registered but gains no paid program", () => {
  assert.equal(accountClass(pocket), "pocket");
  assert.equal(decide("notes", "launch", pocket), OUTCOME.ALLOWED);
  assert.equal(decide("mothlight", "launch", pocket), OUTCOME.ENTITLEMENT_REQUIRED);
  assert.equal(decide("signal-room", "full", pocket), OUTCOME.ENTITLEMENT_REQUIRED);
  assert.equal(decide("signal-room", "launch", pocket), OUTCOME.PREVIEW);
});
test("owner versus non-owner: ownership is per program", () => {
  assert.equal(decide("mothlight", "full", owner), OUTCOME.ALLOWED);
  assert.equal(decide("last-kick", "full", owner), OUTCOME.ENTITLEMENT_REQUIRED);
  assert.equal(decide("mothlight", "full", { ...owner, owned: new Set(["mothlight"]) }), OUTCOME.ALLOWED);
});
test("the preview free part never implies full access; the private preview record does", () => {
  assert.ok(isPermitted(decide("signal-room", "launch", pocket)));
  assert.notEqual(decide("signal-room", "full", pocket), OUTCOME.ALLOWED);
  assert.equal(decide("signal-room", "full", previewer), OUTCOME.ALLOWED);
  assert.equal(decide("signal-room", "launch", previewer), OUTCOME.ALLOWED);
});
test("unknown, malformed and inherited ids are unavailable", () => {
  for (const id of ["xyz", "Mothlight", "__proto__", "constructor", "", null, 42, "../notes"]) {
    assert.equal(decide(id, "launch", owner), OUTCOME.UNAVAILABLE, String(id));
  }
});
test("pending and failed checks never grant protected content", () => {
  assert.equal(decide("mothlight", "launch", loading), OUTCOME.PENDING);
  assert.equal(decide("mothlight", "full", failed), OUTCOME.ERROR);
  assert.equal(decide("mothlight", "full", undefined), OUTCOME.PENDING);
  assert.ok(!isPermitted(OUTCOME.PENDING) && !isPermitted(OUTCOME.ERROR));
  assert.equal(hasEntitlement({ status: "loading", owned: ["mothlight"], preview: true }, "mothlight"), false);
  assert.equal(hasEntitlement({ status: "error", owned: ["mothlight"], preview: true }, "mothlight"), false);
});
test("the admin role is not ownership, and only admins pass administrative checks", () => {
  assert.equal(accountClass(admin), "admin");
  assert.equal(decide("mothlight", "full", admin), OUTCOME.ENTITLEMENT_REQUIRED);
  assert.equal(decide(null, "admin", admin), OUTCOME.ALLOWED);
  assert.equal(decide(null, "admin", pocket), OUTCOME.DENIED);
  assert.equal(decide(null, "admin", guest), OUTCOME.AUTH_REQUIRED);
  assert.equal(decide(null, "admin", { ...owner, isOwner: true }), OUTCOME.DENIED);
});
test("forged client claims grant nothing: only ready server facts count", () => {
  const forged = { status: "guest", owned: ["mothlight"], preview: true, isOwner: true, role: "admin" };
  assert.equal(decide("mothlight", "full", forged), OUTCOME.AUTH_REQUIRED);
  assert.equal(decide("mothlight", "full", { ...pocket, isOwner: true, entitled: true }), OUTCOME.ENTITLEMENT_REQUIRED);
  assert.equal(decide("mothlight", "full", { ...pocket, preview: "true" }), OUTCOME.ENTITLEMENT_REQUIRED);
});
test("direct URL and forged history origin still resolve to locked without an entitlement", () => {
  const registry = Object.fromEntries(registryIds.map((id) => [id, () => null]));
  const isRestricted = (id) => PROGRAM_CLASSES[id] === PROGRAM_CLASS.RESTRICTED;
  const deny = { checking: false, canOpen: () => false, isRestricted };
  assert.equal(resolveProgramIn(registry, "mothlight", deny).status, "locked");
  assert.equal(resolveProgramIn(registry, "signal-room", deny).status, "resolved");
  const forgedState = openedFrom({ kind: "program", programId: "more-programs", restore: { owned: true } });
  assert.equal(planClose(forgedState, known).action, "back");
  assert.ok(!/history|origin|location\.state/i.test(code("src/hooks/useProgramAccess.js")));
});
test("client access reads only server-derived ownership; no storage, URL or test flag grants", () => {
  const source = code("src/hooks/useProgramAccess.js");
  assert.ok(/useOwnership\(\)/.test(source) && /decideAccess\(/.test(source));
  assert.ok(!/localStorage|sessionStorage|useTestAccess|testAccess|useSearch|window\./.test(source));
  assert.ok(/PROGRAM_CLASSES/.test(code("src/hooks/useProgramResolver.js")));
});
test("server: every account-scoped function requires a session and uses the session id, never a client id", () => {
  for (const file of ["src/lib/ownership-fns.js", "src/lib/checkout-fns.js", "src/lib/account-fns.js", "src/lib/bulletin-fns.js"]) {
    const source = code(file);
    const fns = source.split("createServerFn(").slice(1);
    for (const fn of fns) assert.ok(/\.middleware\(\[requireUser\]\)/.test(fn), `${file}: server function without requireUser`);
    assert.ok(!/accountId|account_id|userId/.test(source.replace(/order\.account_id !== context\.user\.id/, "")), `${file}: client-supplied account id`);
  }
  assert.ok(/context\.user\.role !== "admin"/.test(code("src/lib/ownership-fns.js")));
  assert.ok(/order\.account_id !== context\.user\.id/.test(code("src/lib/checkout-fns.js")));
  assert.ok(/decideAccess\(/.test(code("src/lib/ownership.server.js")));
});
test("account data isolation: every account entity is admin-only for all four operations", () => {
  for (const name of ["ProgramOwnership", "PreviewAccess", "CreditAccount", "LedgerEntry", "SparetimeOrder", "BulletinProfile", "BulletinPost", "BulletinAnswer", "BulletinFollow", "BulletinPocket", "BulletinBlock", "BulletinReport"]) {
    const schema = JSON.parse(read(`base44/entities/${name}.jsonc`));
    for (const op of ["read", "create", "update", "delete"]) assert.deepEqual(schema.rls[op], { user_condition: { role: "admin" } }, `${name}.${op}`);
  }
});
test("account switching: account-scoped caches are keyed by account and never retained", () => {
  for (const file of ["src/components/sparetime/OwnershipProvider.jsx", "src/hooks/useCredit.js"]) {
    const source = code(file);
    assert.ok(/queryKey: \["\w+", user\?\.id \?\? null\]/.test(source), file);
    assert.ok(/gcTime: 0/.test(source) && /enabled: Boolean\(user\)/.test(source), file);
    assert.ok(!/placeholderData|keepPreviousData/.test(source), file);
  }
});
test("future programs inherit the contract: unlisted registered ids are free, listed ones need entitlement", () => {
  const future = (id) => known(id) || id === "future-program" || id === "future-paid";
  const classes = { ...PROGRAM_CLASSES };
  assert.equal(classifyProgram("future-program", future), PROGRAM_CLASS.FREE);
  assert.equal(decideAccess({ programId: "future-program", account: guest, isKnownProgram: future }).outcome, OUTCOME.ALLOWED);
  assert.equal(classes["future-paid"], undefined);
});
