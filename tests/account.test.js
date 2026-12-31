import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCOUNT_PLACE, accountState, carriedEmail, carryEmail, sameEmail } from "../src/lib/account.js";
import { removeAccount } from "../src/lib/account.server.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const person = { id: "u1", email: "Ada@example.com", role: "user" };

/** A pretend Base44: `rows` by entity, and a list of everything deleted, in order. */
function pretend(user, rows = {}, { failUser = false, failStore = null } = {}) {
  const deleted = [];
  const entity = (name) => ({
    filter: async ({ account_id, status }) => {
      if (failStore === name) throw new Error("down");
      return (rows[name] ?? []).filter((row) => row.account_id === account_id && (!status || status.$in.includes(row.status)));
    },
    deleteMany: async ({ account_id }) => {
      if (failStore === name) throw new Error("down");
      (rows[name] ?? []).filter((row) => row.account_id === account_id).forEach((row) => deleted.push(`${name}:${row.id}`));
    },
    delete: async (id) => {
      if (name === "User" && failUser) throw new Error("down");
      deleted.push(`${name}:${id}`);
    },
  });
  const entities = new Proxy({}, { get: (_, name) => entity(name) });
  return { deleted, context: { user, getBase44: () => ({ asServiceRole: { entities } }) } };
}

test("account: deleting removes this account first, then only its own records, and keeps payment records", async () => {
  const { deleted, context } = pretend(person, {
    CreditAccount: [{ id: "c1", account_id: "u1", balance_cents: 0 }, { id: "c2", account_id: "u2", balance_cents: 500 }],
    ProgramOwnership: [{ id: "p1", account_id: "u1" }, { id: "p2", account_id: "u2" }],
    PreviewAccess: [{ id: "v1", account_id: "u1" }],
    AgeCheck: [{ id: "a1", account_id: "u1" }, { id: "a2", account_id: "u2" }],
    BulletinProfile: [{ id: "b1", account_id: "u1" }, { id: "b2", account_id: "u2" }],
    BulletinPost: [{ id: "n1", account_id: "u1" }, { id: "n2", account_id: "u1" }, { id: "n3", account_id: "u2" }],
    SparetimeOrder: [{ id: "o1", account_id: "u1", status: "settled" }],
  });
  assert.deepEqual(await removeAccount(context, " ada@EXAMPLE.com "), { deleted: true });
  assert.equal(deleted[0], "User:u1");
  assert.deepEqual(deleted.slice(1).sort(), ["AgeCheck:a1", "BulletinPost:n1", "BulletinPost:n2", "BulletinProfile:b1", "CreditAccount:c1", "PreviewAccess:v1", "ProgramOwnership:p1"]);
});

test("account: nothing is deleted for the wrong email, the owner, waiting credit, an open payment or an outage", async () => {
  const wrong = pretend(person);
  await assert.rejects(removeAccount(wrong.context, "someone@example.com"), { status: 400 });
  const owner = pretend({ ...person, role: "admin" });
  assert.deepEqual(await removeAccount(owner.context, person.email), { deleted: false, reason: "owner" });
  const credit = pretend(person, { CreditAccount: [{ id: "c1", account_id: "u1", balance_cents: 1 }] });
  assert.deepEqual(await removeAccount(credit.context, person.email), { deleted: false, reason: "credit" });
  const cases = [wrong, owner, credit];
  for (const status of ["quoted", "pending", "paid"]) {
    const open = pretend(person, { SparetimeOrder: [{ id: "o1", account_id: "u1", status }] });
    assert.equal((await removeAccount(open.context, person.email)).reason, "credit");
    cases.push(open);
  }
  const down = pretend(person, { ProgramOwnership: [{ id: "p1", account_id: "u1" }] }, { failUser: true });
  await assert.rejects(removeAccount(down.context, person.email));
  for (const { deleted } of [...cases, down]) assert.deepEqual(deleted, []);
});

test("account: whose account is deleted comes from the session, never from the browser", () => {
  const source = read("src/lib/account-fns.js");
  assert.match(source, /\.middleware\(\[requireUser\]\)/);
  assert.ok(!/accountId|account_id|userId/.test(source));
});

test("account: the email goes to the sign-in pages in history state, never in an address or in storage", () => {
  assert.equal(carriedEmail(carryEmail(" ada@example.com ")), "ada@example.com");
  for (const state of [undefined, null, {}, { accountEmail: 7 }]) assert.equal(carriedEmail(state), "");
  assert.ok(!ACCOUNT_PLACE.includes("@"));
  const settings = read("src/components/sparetime/settings/AccountSettings.jsx");
  assert.match(settings, /search: \{ returnTo: ACCOUNT_PLACE \}, state: carryEmail\(address\)/);
  assert.ok(!/localStorage|sessionStorage|writeStored/.test(settings));
});

test("account: each state is told apart, and an outage never looks like being signed out", () => {
  assert.equal(accountState({ user: null, isLoadingAuth: true }), "checking");
  assert.equal(accountState({ user: null, authError: null }), "guest");
  assert.equal(accountState({ user: null, authError: { type: "unknown" } }), "error");
  assert.equal(accountState({ user: person, authError: null }), "signed-in");
  assert.ok(!sameEmail("", ""));
});

test("account: email and password come first when signing in, and every sign-in page names itself", () => {
  assert.match(read("src/components/auth/LoginPage.jsx"), /const usePassword = passwordEnabled && !wantsCode;/);
  for (const page of ["login", "register", "forgot-password", "reset-password"]) assert.match(read(`src/routes/${page}.jsx`), /title: ".+ · Sparetime"/);
});
