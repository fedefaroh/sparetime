import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADULT, LATER_KEY, isAdult, readBirthday, rememberTooYoung, wasTooYoung, yearsOld } from "../src/lib/age.js";
import { hasPassed, markPassed } from "../src/lib/age.server.js";
import { createAccount, planAccount } from "../src/lib/account-room.js";
import { clearDevice, clearable } from "../src/lib/clear-device.js";
import { PRIVACY } from "../src/lib/bulletin-rules.js";
import { PROMISES, accountKeeps } from "../src/lib/privacy.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const TODAY = new Date(2026, 11, 31);
const born = (year, month, day) => readBirthday({ year: String(year), month: String(month), day: String(day) }, TODAY);

test("privacy: nobody is counted or followed: Base44's own tracker is off in the page and in the client", () => {
  assert.match(read("vite.config.js"), /analyticsTracker: false/);
  assert.match(read("src/api/base44Client.js"), /analytics: \{ enabled: false \}/);
});

test("age: a birthday is a real day that has come, and years are counted by the calendar", () => {
  for (const bad of [[2023, 2, 29], [2026, 13, 1], [2026, 4, 31], [2027, 1, 1], [1850, 1, 1], [26, 5, 5], ["", 1, 1], [1990, 0, 1], ["19x0", 1, 1]]) assert.equal(born(...bad), null, bad.join("-"));
  assert.deepEqual(born(2024, 2, 29), { year: 2024, month: 2, day: 29 });
  assert.equal(ADULT, 18);
  assert.ok(isAdult(born(2008, 12, 31), TODAY), "18 today");
  assert.ok(!isAdult(born(2009, 1, 1), TODAY), "18 tomorrow");
  assert.equal(yearsOld({ year: 2008, month: 2, day: 29 }, new Date(2026, 1, 28)), 17, "a leap day's birthday waits for March");
  assert.equal(yearsOld({ year: 2008, month: 2, day: 29 }, new Date(2026, 2, 1)), 18);
});

test("age: too young is remembered for a month, as a moment and nothing more", () => {
  const kept = {};
  const now = TODAY.getTime();
  rememberTooYoung((key, value) => { kept[key] = value; }, now);
  assert.deepEqual(kept, { [LATER_KEY]: String(now) });
  const look = (key) => kept[key] ?? null;
  assert.ok(wasTooYoung(look, now) && wasTooYoung(look, now + 29 * 86_400_000));
  assert.ok(!wasTooYoung(look, now + 31 * 86_400_000) && !wasTooYoung(() => null, now) && !wasTooYoung(() => "soon", now));
});

test("age: the question never says what it's looking for, and the birthday never leaves the page", () => {
  const question = read("src/components/auth/AgeQuestion.jsx");
  const register = read("src/components/auth/RegisterPage.jsx");
  assert.ok(!/ADULT|\b1[38]\b|years old|or older|old enough|too young to/.test(question));
  assert.match(question, /onPassed\(\)/);
  assert.ok(!/writeStoredString\([^)]*(birthday|typed)/.test(question) && !/age-fns/.test(question));
  assert.match(read("src/lib/age-fns.js"), /passed: z\.literal\(true\), agreed: z\.literal\(true\) \}\)\.strict\(\)/);
  assert.ok(register.indexOf("<AgeQuestion") < register.indexOf("<GoogleButton"), "asked before Google too");
  assert.match(register, /isCarried\(\) \? "form" : "age"/);
  const { properties, rls } = JSON.parse(read("base44/entities/AgeCheck.jsonc"));
  assert.deepEqual(Object.keys(properties), ["account_id", "passed_at", "agreed_to"]);
  for (const rule of Object.values(rls)) assert.equal(rule.user_condition.role, "admin");
});

test("age: an account has one record, and Bulletin's server won't let one in without it", async () => {
  const rows = [];
  const AgeCheck = { filter: async ({ account_id }) => rows.filter((row) => row.account_id === account_id), create: async (row) => rows.push(row) };
  const as = (id) => ({ user: { id }, getBase44: () => ({ asServiceRole: { entities: { AgeCheck } } }) });
  assert.equal(await hasPassed(as("u1")), false);
  await markPassed(as("u1"), 5);
  await markPassed(as("u1"), 9);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].passed_at, 5);
  assert.ok((await hasPassed(as("u1"))) && !(await hasPassed(as("u2"))));
  const fns = read("src/lib/bulletin-fns.js");
  const join = fns.slice(fns.indexOf("export const joinBulletin"), fns.indexOf("export const logOnToBulletin"));
  assert.ok(join.indexOf("age.hasPassed(context)") > 0 && join.indexOf("age.hasPassed(context)") < join.indexOf("bulletin.join("));
});

test("privacy: deleting everything takes all of Sparetime's own and nothing else", () => {
  const store = (data) => ({ data, get length() { return Object.keys(data).length; }, key: (i) => Object.keys(data)[i], removeItem: (key) => { delete data[key]; } });
  const local = store({ "sparetime.name": "Ada", "sparetime.notes.v1": "x", "sparetime.plot.backup.7": "x", [LATER_KEY]: "1", base44_access_token: "t" });
  const session = store({ "sparetime.restored": "x", other: "y" });
  assert.ok(clearDevice(local, session));
  assert.deepEqual(Object.keys(local.data), [LATER_KEY, "base44_access_token"]);
  assert.deepEqual(Object.keys(session.data), ["other"]);
  assert.deepEqual(clearable(["sparetime.name", LATER_KEY]), ["sparetime.name"]);
  assert.equal(clearDevice({ length: 1, key: () => "sparetime.name", removeItem: () => { throw new Error("no"); } }, session), false);
});

test("privacy: every part says something, and Bulletin isn't mentioned before it's open", () => {
  for (const [title, text] of [...PROMISES, ...accountKeeps(true)]) assert.ok(title && text.length > 40, title);
  assert.ok(!/Bulletin/.test(JSON.stringify(accountKeeps(false))) && /Bulletin/.test(JSON.stringify(accountKeeps(true))));
});

test("privacy: only Sparetime is named: not what it's built on, not who runs it, not the lettering", () => {
  const said = JSON.stringify([PROMISES, accountKeeps(true), PRIVACY]) + read("src/components/sparetime/settings/AboutSettings.jsx");
  assert.ok(!/base44|google|runs sparetime|built on|lettering|hyperlegible/i.test(said));
});

test("account room: the drawer has room for a form at every size, and it's only gray", () => {
  for (const [W, H] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1024, 640], [1280, 800], [1920, 1080]]) {
    const plan = planAccount(W, H), { pane } = plan;
    assert.ok(pane.x >= 0 && pane.x + pane.w <= plan.w && pane.y + pane.h < plan.h && pane.h * plan.scale >= 240 && pane.w * plan.scale >= 290, `${W}x${H}: ${pane.w} by ${pane.h}`);
    for (const part of ["morning", "night"]) {
      const room = createAccount(plan, part, { name: "Ada" }), a = new Uint32Array(room.width * room.height);
      room.frame(a, 30, {});
      assert.ok(a.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)), `${W}x${H}`);
    }
  }
});
