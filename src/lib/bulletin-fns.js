import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import * as bulletin from "@/lib/bulletin.server";

const words = (most) => z.string().max(most);
const before = z.number().int().positive().optional();
const details = { name: words(200), picture: words(40), about: words(1000).optional(), away: words(400).optional(), signature: words(400).optional(), station: words(40).optional(), wallpaper: words(40).optional() };

export const getMyBulletin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    bulletin.assertOpen();
    return { profile: await bulletin.whoAmI(context) };
  });

export const checkHandle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.handleIsFree(context, data.handle);
  });

export const joinBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), ...details }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.join(context, data);
  });

export const logOnToBulletin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    bulletin.assertOpen();
    return bulletin.logOn(context);
  });

export const getBoard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ before }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.readBoard(context, data.before);
  });

export const getBulletinProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ handle: words(60), before }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.readProfile(context, data.handle, data.before);
  });

export const saveBulletinProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object(details))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.saveProfile(context, data);
  });

export const writeBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ text: words(5000), paper: words(20), share: z.object({ kind: words(20), id: words(40), title: words(400), text: words(5000) }).nullable() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.writePost(context, data);
  });

export const deleteBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(40) }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.deletePost(context, data.id);
  });

export const pinBulletinPost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: words(40).nullable() }))
  .handler(({ data, context }) => {
    bulletin.assertOpen();
    return bulletin.pinPost(context, data.id);
  });
