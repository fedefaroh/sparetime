import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as age from "@/lib/age.server";
import { requireUser } from "@/lib/auth-middleware";
import * as bulletin from "@/lib/bulletin.server";

const words = (most) => z.string().max(most);
const before = z.number().int().positive().optional();
const details = { name: words(200), picture: words(300), about: words(1000).optional(), away: words(400).optional(), signature: words(400).optional(), station: words(40).optional(), wallpaper: words(40).optional(), frame: words(40).optional(), plate: words(40).optional(), light: words(40).optional(), hold: words(40).optional(), keeps: z.array(words(40)).max(12).optional(), facts: z.array(z.object({ about: words(40), text: words(300) })).max(12).optional() };

export const getMyBulletin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    bulletin.assertOpen(context.user);
    return { profile: await bulletin.whoAmI(context) };
  });

export const checkHandle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.handleIsFree(context, data.handle);
  });

export const joinBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), agreed: z.boolean(), ...details }))
  .handler(async ({ data, context }) => {
    bulletin.assertOpen(context.user);
    if (!(await age.hasPassed(context))) return { problem: "There’s a question to answer first, in Settings, under You." };
    return bulletin.join(context, data);
  });

export const logOnToBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.logOn(context);
  });

export const getBoard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ before, following: z.boolean() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readBoard(context, data.before, data.following);
  });

export const getBulletinProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), before }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readProfile(context, data.handle, data.before);
  });

export const saveBulletinProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object(details))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.saveProfile(context, data);
  });

export const writeBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ text: words(5000), paper: words(20), share: z.object({ kind: words(20), id: words(40), title: words(400), text: words(5000) }).nullable() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.writePost(context, data);
  });

export const deleteBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(40) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.deletePost(context, data.id);
  });

export const pinBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(40).nullable() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.pinPost(context, data.id);
  });

export const getFollows = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readFollows(context);
  });

export const followOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), on: z.boolean() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.follow(context, data.handle, data.on);
  });

export const getConnections = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readConnections(context, data.handle);
  });

export const getBulletinPeople = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readPeople(context);
  });

export const findOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ words: words(200) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.find(context, data.words);
  });

export const getBulletinPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(60) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readPin(context, data.id);
  });

export const getAnswerCounts = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(words(60)).max(100) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.countAnswers(context, data.ids);
  });

export const answerOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(60), text: words(5000) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.answerPin(context, data.id, data.text);
  });

export const deleteBulletinAnswer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(40) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.deleteAnswer(context, data.id);
  });

export const getPocket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readPocket(context);
  });

export const putInPocket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(60), on: z.boolean() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.pocketPin(context, data.id, data.on);
  });

export const getBlocks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readBlocks(context);
  });

export const blockOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), on: z.boolean() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.block(context, data.handle, data.on);
  });

export const reportOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: words(20), id: words(60), reason: words(20), note: words(2000) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.report(context, data);
  });

export const getDesk = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.readDesk(context);
  });

export const settleOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: words(20), id: words(60), down: z.boolean() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.settle(context, data);
  });

export const pauseOnBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), days: z.number().int().min(-1).max(365) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen(context.user);
    return bulletin.pause(context, data.handle, data.days);
  });
