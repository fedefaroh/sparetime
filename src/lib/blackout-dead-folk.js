// The ones who come out in Dead Hours. They were the street's: a baker in an apron, somebody in their good coat, somebody in a
// nightshirt. You can tell the six sorts by how they hold themselves. Everybody of a sort is made once and shared.
import * as T from "three";
import { HEAD, AL, AR, EL, ER, FL, FR, GRIP, HL, HR, KL, KR, MUZZLE, SL, SR, createFall, stepFall, unit } from "./blackout-bones.js";
import { body } from "./blackout-folk.js";
import { Batch, CLOTH, grey } from "./blackout-make.js";
const { abs, cos, max, min, PI, sin } = Math;
const LOOKS = [{ coat: 0.62, legs: 0.2, skin: 0.6 }, { coat: 0.17, legs: 0.1, skin: 0.68 }, { coat: 0.8, legs: 0.55, skin: 0.55 }];
/** The singer's in a long pale evening dress, and the smith's in a leather apron. */
const OWN = { singer: { coat: 0.95, legs: 0.5, skin: 0.72 }, smith: { coat: 0.15, legs: 0.07, skin: 0.4 } };
const cube = new T.BoxGeometry(1, 1, 1);

/** Makes them for one picture. `make(e)` is somebody, in the shape folk() gives, and `dispose()` gives back what they share. */
export function deadFolk() {
  const made = new Map(), shine = new T.MeshBasicMaterial({ color: grey(0.95) });
  const part = (parent, key, draw) => { if (!made.has(key)) { const b = new Batch(); draw(b); made.set(key, b.mesh(body).geometry); } const m = new T.Mesh(made.get(key), body); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const make = (e) => {
    const { kind, look: n } = e, { coat, legs: cloth, skin } = OWN[kind] ?? LOOKS[n], big = kind === "big", thin = kind === "runner", singer = kind === "singer", smith = kind === "smith", plain = !singer && !smith, wide = smith ? 1.5 : singer ? 0.8 : big ? 1.28 : thin ? 0.86 : 1, id = `${kind} ${n}`, crawl = kind === "crawler";
    const g = new T.Group(), trunk = new T.Group(), head = new T.Group(); g.add(trunk); trunk.add(head); head.position.set(0, 0.64, -0.03); if (big) g.scale.setScalar(1.17); if (smith) { g.scale.setScalar(1.6); head.scale.setScalar(0.86); } if (singer) g.scale.setScalar(1.05);
    const legs = [0, 1].map((s) => {
      const hip = new T.Group(), knee = new T.Group(); hip.position.set((s ? 1 : -1) * 0.115 * wide, 0.84, 0); knee.position.set(0, -0.4, 0); hip.add(knee); g.add(hip);
      part(hip, `hip ${id}`, (b) => b.rod([0, 0.04, 0], [0, -0.42, 0], 0.1 * wide, cloth, { end: 0.8, pat: CLOTH }));
      const shin = part(knee, `knee ${id} ${s}`, (b) => { b.rod([0, 0.02, 0], [0, s ? -0.22 : -0.36, 0], 0.085 * wide, cloth, { end: 1.12, pat: CLOTH }); if (s) b.rod([0, -0.2, 0], [0, -0.38, 0], 0.045, skin, { end: 0.85 }); b.box(-0.055, 0.055, -0.44, -0.36, -0.19, 0.07, s ? skin * 0.9 : 0.08); }); // one shoe's gone
      const torn = part(hip, `torn hip ${id}`, (b) => { for (let k = 0; k < 5; k++) { const a = k * 1.26; b.mid(sin(a) * 0.05 * wide, -0.44 - (k % 2) * 0.03, cos(a) * 0.05 * wide, 0.045, 0.1, 0.02, cloth * 0.9, CLOTH, 0, a, 0.1); } }); torn.visible = false; // what's left of the trouser
      return { hip, knee, shin, torn };
    });
    part(trunk, `trunk ${id}`, (b) => {
      const r = (y0, y1, r0, r1, t = coat) => b.rod([0, y0, 0], [0, y1, 0], r0 * wide, t, { end: r1 / r0, seg: 10, flat: 0.68, pat: CLOTH });
      r(0, 0.38, 0.185, 0.215); r(0.38, 0.6, 0.215, 0.13);
      if (singer) { // the dress, off one shoulder, with a train that's been through the wet, and gloves of it gone
        b.rod([0, 0.06, 0], [0, -0.3, 0.01], 0.15, coat, { end: 1.1, seg: 12, flat: 0.74, pat: CLOTH }); b.rod([0, -0.3, 0.01], [0, -0.72, 0.05], 0.165, coat * 0.92, { end: 1.75, seg: 12, flat: 0.95, pat: CLOTH });
        for (let k = 0; k < 7; k++) { const a = k * 0.9; b.mid(sin(a) * 0.25, -0.74 - (k % 3) * 0.03, 0.05 + cos(a) * 0.24, 0.1, 0.12, 0.02, 0.4, CLOTH, 0, a, 0.1); } b.cut([[-0.16, 0.5], [0.13, 0.33], [0.13, 0.24], [-0.16, 0.41]], -0.135, -0.118, 0, "x", 0.25); b.rod([0, 0.07, 0], [0, 0.1, 0], 0.158, 0.2, { seg: 12, flat: 0.72 });
      }
      if (smith) { // a hump of shoulders, and the apron from the forge
        b.rod([-0.33, 0.5, 0.05], [0.33, 0.5, 0.05], 0.15, coat, { seg: 9, pat: CLOTH }); b.rod([0, 0.3, 0.1], [0, 0.58, 0.07], 0.24, coat, { end: 0.7, seg: 10, flat: 0.8, pat: CLOTH });
        b.box(-0.21, 0.21, -0.3, 0.4, -0.262, -0.225, 0.045); for (let k = 0; k < 6; k++) b.mid(-0.175 + k * 0.07, -0.33 - ((k * 7) % 4) * 0.03, -0.243, 0.062, 0.12 + ((k * 7) % 4) * 0.05, 0.03, 0.045, 0, 0, 0, (k % 3 - 1) * 0.08); b.box(-0.12, 0.12, 0.36, 0.54, -0.235, -0.18, 0.1); for (const s of [-1, 1]) { b.box(s * 0.12 - 0.02, s * 0.12 + 0.02, 0.48, 0.64, -0.2, 0.05, 0.16); for (const y of [0.34, 0.02, -0.24]) b.mid(s * 0.18, y, -0.266, 0.02, 0.02, 0.01, 0.4); }
        b.rod([0, 0.06, 0], [0, 0.11, 0], 0.285, 0.2, { seg: 12, flat: 0.78 }); for (const [x, y, t] of [[-0.1, 0.22, 0.5], [0.06, 0.3, -0.35]]) b.mid(x, y, -0.264, 0.16, 0.018, 0.008, 0.11, 0, 0, 0, t); // two long rips b.rod([0.24, 0.05, -0.2], [0.27, -0.3, -0.19], 0.014, 0.6, { seg: 5 }); // a belt, and tongs in it
      }
      if (plain && n === 0) { b.box(-0.13 * wide, 0.13 * wide, -0.34, 0.42, -0.17 * wide, -0.145 * wide, 0.95, CLOTH); b.box(-0.09, 0.09, 0.4, 0.56, -0.15 * wide, -0.12 * wide, 0.95); b.box(0.04, 0.13 * wide, -0.36, -0.2, -0.175 * wide, -0.14 * wide, 0.1); b.rod([0, 0.08, 0], [0, 0.11, 0], 0.2 * wide, 0.9, { seg: 10, flat: 0.7 }); } // the apron, with a corner off it
      if (plain && n === 1) { b.rod([0, 0.1, 0], [0, -0.3, 0.02], 0.19 * wide, coat, { end: 1.35, seg: 9, flat: 0.72, pat: CLOTH }); for (const s of [-1, 1]) b.mid(s * 0.08 * wide, 0.5, -0.1 * wide, 0.05, 0.2, 0.06, coat * 1.7, 0, 0, 0, s * 0.35); b.box(-0.045, 0.045, 0.3, 0.57, -0.155 * wide, -0.12, 0.85); b.mid(0.03, 0.4, -0.165 * wide, 0.035, 0.24, 0.02, 0.12, 0, 0, 0, 0.3); } // a good coat, and the tie's come round
      if (plain && n === 2) { b.rod([0, 0.12, 0], [0, -0.52, 0.02], 0.19 * wide, coat, { end: 1.4, seg: 9, flat: 0.8, pat: CLOTH }); for (const [x, y] of [[-0.12, -0.2], [0.1, -0.35], [0.05, 0.2]]) b.box(x - 0.035, x + 0.035, y, y + 0.09, -0.24, -0.12, 0.2); } // a nightshirt, in holes
      b.mid(-0.16 * wide, 0.47, -0.07, 0.09, 0.05, 0.09, skin * 0.8, 0, 0, 0, 0.5); // where the shoulder's torn
    });
    const arms = [0, 1].map((s) => { const a = new T.Group(); a.position.set((s ? 1 : -1) * 0.205 * wide, 0.53, 0); trunk.add(a);
      const whole = part(a, `arm ${id} ${s}`, (b) => { b.rod([0, 0.02, 0], [0, -0.27, 0], 0.066 * wide, coat, { end: 0.9, pat: CLOTH }); b.rod([0, -0.27, 0], [0, s ? -0.4 : -0.5, -0.02], 0.056 * wide, coat, { end: s ? 1.25 : 0.95, pat: CLOTH }); b.rod([0, -0.38, -0.01], [0, -0.54, -0.02], 0.036 * wide, skin, { end: 0.9 }); b.mid(0, -0.585, -0.03, 0.075 * wide, 0.09, 0.05, skin); for (let k = 0; k < 3; k++) b.mid((k - 1) * 0.027 * wide, -0.655, -0.05, 0.018, 0.09, 0.022, skin * 1.1, 0, 0.5); });
      if (smith) part(a, `forearm ${s}`, (b) => { b.rod([0, -0.24, 0], [0, -0.5, -0.02], 0.1, skin, { end: 0.72, seg: 9 }); b.mid(0, -0.6, -0.03, 0.15, 0.14, 0.11, skin * 0.9); if (s) for (let k = 0; k < 7; k++) b.mid(0.03 * (k % 2), -0.5 - k * 0.055, -0.1, k % 2 ? 0.016 : 0.05, 0.062, k % 2 ? 0.05 : 0.016, 0.26); }); // and a length of chain still round one wrist
      const torn = part(a, `torn arm ${id}`, (b) => { b.rod([0, 0.02, 0], [0, -0.1, 0], 0.066 * wide, coat, { end: 1.05, pat: CLOTH }); for (let k = 0; k < 5; k++) { const t = k * 1.26; b.mid(sin(t) * 0.045 * wide, -0.13 - (k % 2) * 0.03, cos(t) * 0.045 * wide, 0.04, 0.1, 0.02, coat * 0.85, CLOTH, 0, t, 0.1); } }); torn.visible = false;
      return Object.assign(a, { whole, torn }); });
    part(head, `head ${id}`, (b) => {
      b.rod([0, -0.08, 0.01], [0, 0.03, 0], 0.05 * (big ? 1.5 : 1), skin * 0.8, { seg: 7 });
      b.rod([0, 0.045, -0.01], [0, 0.1, 0], 0.086, skin, { end: 1.22, seg: 8, flat: 1.1 }); b.rod([0, 0.1, 0], [0, 0.235, 0.012], 0.105, skin, { end: 0.86, seg: 8, flat: 1.1 });
      b.mid(0.008, -0.004, -0.045, 0.1, 0.045, 0.1, skin * 0.85, 0, 0.3); b.box(-0.045, 0.05, 0.02, 0.058, -0.105, -0.03, 0.01); // the jaw, hanging
      for (const s of [-1, 1]) b.box(s * 0.043 - 0.027, s * 0.043 + 0.027, 0.115, 0.163, -0.119, -0.07, 0.01); b.mid(0, 0.095, -0.118, 0.026, 0.04, 0.03, skin * 0.7);
      if (singer) { b.rod([0, 0.2, 0.02], [0, 0.26, 0.02], 0.112, 0.1, { seg: 9, end: 0.7 }); for (let k = 0; k < 9; k++) { const a = -1.9 + k * 0.475, long = 0.34 + (k % 3) * 0.1; b.mid(sin(a) * 0.1, 0.22 - long / 2, 0.035 + cos(a) * 0.09, 0.055, long, 0.035, 0.08 + (k % 2) * 0.05, CLOTH, 0, a, 0.06); } } // long hair, down
      else if (smith) { b.box(-0.07, 0.075, -0.1, 0.02, -0.115, -0.03, 0.14, CLOTH); b.box(-0.055, 0.06, -0.17, -0.1, -0.1, -0.03, 0.12, CLOTH); b.box(-0.095, 0.095, 0.166, 0.2, -0.13, -0.05, skin * 0.55); for (let k = 0; k < 6; k++) { const a = 0.9 + k * 0.87; b.mid(sin(a) * 0.09, 0.19, 0.02 + cos(a) * 0.08, 0.06, 0.12, 0.05, 0.07, CLOTH, 0, a, 0.15); } } // a beard, and one heavy brow
      else if (n === 0) { b.rod([0.01, 0.2, 0.01], [0.03, 0.25, 0.01], 0.115, 0.95, { seg: 10 }); b.rod([0.03, 0.25, 0.01], [0.07, 0.36, 0.02], 0.13, 0.9, { seg: 10, end: 1.1, pat: CLOTH }); } // the baker's hat
      else for (let k = 0; k < 7; k++) { const a = 0.6 + k * 0.72; b.mid(sin(a) * 0.09, 0.2 - (k % 3) * 0.03, 0.02 + cos(a) * 0.08, 0.06, 0.1 + (k % 2) * 0.05, 0.05, n === 1 ? 0.12 : 0.72, CLOTH, 0, a, 0.15); } // what's left of their hair
    });
    const eyes = [-1, 1].map((s) => { const m = new T.Mesh(cube, shine); m.position.set(s * 0.043, 0.139, -0.121); m.scale.set(0.02, 0.016, 0.01); head.add(m); return m; });
    const mouth = singer ? new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(0.01) })) : null; if (mouth) { mouth.position.set(0.003, 0.03, -0.101); mouth.visible = false; head.add(mouth); }
    const lean = plain ? n - 1 : 0; let cry = 0; const calls = 0.95; // each lists their own way
    // Once they're down they're a few weights on rods, the same as the crew, starting from however they stood.
    let fall = null, still = false, heft = 0; const at = (i) => new T.Vector3(...fall.at[i]).divideScalar(g.scale.x);
    const begin = (one, w) => {
      g.updateMatrixWorld(true); const from = (o, y, z = 0) => o.localToWorld(new T.Vector3(0, y, z)).toArray(), p = [];
      [[HL, SL, EL, AL, KL, FL], [HR, SR, ER, AR, KR, FR]].forEach(([h, s, e, a, k, f], i) => { p[h] = from(legs[i].hip, 0); p[k] = from(legs[i].knee, 0); p[f] = from(legs[i].knee, -0.38); p[s] = from(arms[i], 0); p[e] = from(arms[i], -0.27); p[a] = from(arms[i], -0.55); });
      p[HEAD] = from(head, 0.13); p[GRIP] = [...p[AR]]; p[MUZZLE] = from(arms[1], -0.7);
      return createFall(p, { way: unit([one.fall[0], 0, one.fall[1]]).filter((_, i) => i !== 1), boxes: w.place.boxes, seed: one.x * 3.1 + one.z * 1.7 });
    };
    const face = (o, up, right, under) => { const y = up.normalize(), z = new T.Vector3().crossVectors(right, y).normalize(), x = new T.Vector3().crossVectors(y, z), whole = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); o.quaternion.copy(under ? under.clone().invert().multiply(whole) : whole); return whole; };
    const lie = () => {
      const hips = at(HL).add(at(HR)).multiplyScalar(0.5), chest = at(SL).add(at(SR)).multiplyScalar(0.5), right = at(SR).sub(at(SL)).add(at(HR)).sub(at(HL)).normalize();
      trunk.position.copy(hips); const turn = face(trunk, chest.sub(hips), right); face(head, at(HEAD).sub(new T.Vector3(0, 0.6, -0.02).applyQuaternion(turn).add(hips)), right, turn);
      [[HL, KL, FL, SL, AL], [HR, KR, FR, SR, AR]].forEach(([h, k, f, s, a], i) => { legs[i].hip.position.copy(at(h)); const thigh = face(legs[i].hip, at(h).sub(at(k)), right); face(legs[i].knee, at(k).sub(at(f)), right, thigh); face(arms[i], at(s).sub(at(a)), right, turn); });
    };
    const joints = [trunk, head, ...legs.flatMap(({ hip, knee }) => [hip, knee]), ...arms], held = joints.map(() => [new T.Vector3(), new T.Quaternion()]);
    return {
      g, shared: true, seen: 1e9,
      /** An arm or a leg that's just gone: the same one, on its own, from where it was. */
      shed(k) {
        const from = k > 1 ? legs[k - 2].shin : arms[k].whole, m = new T.Mesh(from.geometry, body); g.updateMatrixWorld(true); from.matrixWorld.decompose(m.position, m.quaternion, m.scale);
        m.castShadow = m.receiveShadow = true; return m;
      },
      pose(one, w, dt, i) {
        const t = one.stride * PI, going = min(1, one.moving / (thin ? 4 : 1.8)), grab = min(1, one.grab * 3.2), blind = one.cover ?? 0, dead = min(1, one.dead), drop = dead * dead, hurt = one.hurt, sway = sin(w.time * 1.3 + i * 1.7);
        const sink = one.dead ? max(0, (one.gone ?? 0) - 5.4) * 0.22 : (1 - one.up) ** 2 * (crawl ? 0.5 : 1.5);
        if (one.off) { arms.forEach((a, k) => { a.whole.visible = !one.off[k]; a.torn.visible = one.off[k]; }); legs.forEach(({ shin, torn }, k) => { shin.visible = !one.off[k + 2]; torn.visible = one.off[k + 2]; }); }
        heft += ((w.time - (one.tearing ?? -9) < 0.25 ? 1 : 0) - heft) * (1 - Math.exp(-dt * 7)); // both hands on a board
        cry += ((one.cry ? min(1, one.cry / calls) : 0) - cry) * (1 - Math.exp(-dt * 9)); if (mouth) { mouth.visible = cry > 0.1; mouth.scale.set(0.05, 0.02 + cry * 0.085, 0.03); }
        const down = crawl ? 1 : one.low ? min(1, (1 - one.tall) / 1.72) : 0;
        g.position.set(one.x, (one.y ?? 0) - sink, one.z); g.rotation.set(0, one.yaw, 0); g.visible = !w.back;
        for (const m of eyes) m.visible = !one.dead;
        if (fall) { g.position.set(0, -sink, 0); g.rotation.set(0, 0, 0); if (!still) { still = !stepFall(fall, dt); lie(); } return; }
        if (down < 1) upright(); if (down <= 0 || down >= 1) { if (down) along(); } else { // on the way down
          joints.forEach((o, k) => { held[k][0].copy(o.position); held[k][1].copy(o.quaternion); }); along(); const e = 1 - (1 - down) ** 2; joints.forEach((o, k) => { o.position.lerp(held[k][0], 1 - e); o.quaternion.slerp(held[k][1], 1 - e); });
        }
        if (one.dead && !crawl && !one.low) fall = begin(one, w);
        function along() { // on their front, by the arms
          const back = 0.66; trunk.position.set(0, 0.2 + abs(sin(t)) * 0.03, back); trunk.rotation.set(-1.32 + hurt * 0.2, sin(t) * 0.12, sin(t) * 0.1); head.rotation.set(dead ? 0 : 1.05 + grab * 0.25, sin(t) * 0.15, lean * 0.3);
          legs.forEach(({ hip, knee }, k) => { hip.position.set((k ? 1 : -1) * 0.12, 0.13, back + 0.02); hip.rotation.set(1.5, (k ? 1 : -1) * 0.14 + sin(t) * 0.08, 0); knee.rotation.x = k ? 0.05 : -0.25; });
          arms.forEach((a, k) => { const reach = sin(t + (k ? PI : 0)); a.rotation.set(2.5 + reach * 0.5 * (going || 0.2) + grab * 0.5, 0, (k ? 1 : -1) * 0.35); });
          if (dead) { trunk.position.y = 0.16; arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (0.35 + drop * 0.6); }); }
        }
        function upright() {
          legs.forEach(({ hip, knee }, k) => { const s = sin(t + (k ? PI : 0)), stiff = !thin && !k ? 0.45 : 1; hip.rotation.x = s * (thin ? 0.95 : 0.5) * going * stiff; hip.rotation.z = (k ? 1 : -1) * 0.05; knee.rotation.x = -(0.1 + max(0, cos(t + (k ? PI : 0))) * (thin ? 1.3 : 0.75) * going * stiff); });
          trunk.position.set(0, 0.84 + abs(sin(t)) * 0.03 * going, 0); trunk.rotation.set(-(smith ? 0.34 : thin ? 0.5 * going + 0.1 : big ? 0.2 : 0.14) - grab * 0.22 + hurt * 0.4, sin(t) * 0.12 * going, lean * 0.09 + sin(t) * 0.09 * going + sway * 0.02);
          head.rotation.set((thin ? 0.35 * going : smith ? 0.24 : 0.05) + hurt * 0.3 - blind * 0.3, sway * 0.1, lean * 0.34 + (n === 1 ? 0.3 : 0));
          arms.forEach((a, k) => { const hang = thin ? 0.4 + sin(t + (k ? 0 : PI)) * 0.9 * going : (k === n % 2 || big ? 1.15 : 0.35) + sin(t + k * 2) * 0.1, up = hang + ((smith ? 2.8 : 1.62) - hang) * grab; const pull = 1.85 + sin(w.time * 7.5 + i * 2 + k * 0.5) * 0.28; a.rotation.set(((up + (2.35 - up) * blind) * (1 - heft) + pull * heft) * (1 - cry) - 0.35 * cry, 0, (k ? 1 : -1) * 0.75 * cry +  (k ? 1 : -1) * (0.1 - 0.16 * grab) - (k ? 1 : -1) * 0.55 * blind); });
          if (cry > 0.01) { trunk.rotation.x += 0.32 * cry; head.rotation.x += 0.7 * cry; head.rotation.z *= 1 - cry; }
          const duck = one.stoop ?? 0; if (duck > 0.01) { trunk.rotation.x -= 0.85 * duck; head.rotation.x += 0.75 * duck; g.position.y -= 0.14 * duck; legs.forEach(({ hip, knee }) => { hip.rotation.x += 0.5 * duck; knee.rotation.x -= 0.9 * duck; }); arms.forEach((a) => { a.rotation.x += 0.5 * duck * (1 - heft); }); } // under a doorway
        }
      },
    };
  };
  return { make, dispose: () => { for (const one of made.values()) one.dispose(); shine.dispose(); } };
}
