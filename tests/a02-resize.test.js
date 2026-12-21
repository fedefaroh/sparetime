import test from "node:test";
import assert from "node:assert/strict";
import { fitWindowBox, resizeWindowBox, windowProfile, WINDOW_PROFILES } from "../src/lib/window-resize.js";
const bounds={width:1000,height:800};
const start={x:200,y:150,width:600,height:500};
const limits=windowProfile("Notes");
const resize=(direction,dx,dy,box=start,area=bounds,profile=limits)=>resizeWindowBox(box,direction,dx,dy,area,profile);
const cases=[
 ["n",0,-60,{x:200,y:90,width:600,height:560}],
 ["ne",70,-60,{x:200,y:90,width:670,height:560}],
 ["e",70,0,{x:200,y:150,width:670,height:500}],
 ["se",70,60,{x:200,y:150,width:670,height:560}],
 ["s",0,60,{x:200,y:150,width:600,height:560}],
 ["sw",-70,60,{x:130,y:150,width:670,height:560}],
 ["w",-70,0,{x:130,y:150,width:670,height:500}],
 ["nw",-70,-60,{x:130,y:90,width:670,height:560}],
];
for(const [direction,dx,dy,expected] of cases) test(direction+" anchors opposite edges",()=>assert.deepEqual(resize(direction,dx,dy),expected));
test("corner shrink respects program minima",()=>assert.deepEqual(resize("se",-900,-900),{x:200,y:150,width:360,height:280}));
test("upper left shrink keeps right and bottom stationary",()=>assert.deepEqual(resize("nw",900,900),{x:440,y:370,width:360,height:280}));
test("lower right expansion stops at viewport",()=>assert.deepEqual(resize("se",900,900),{x:200,y:150,width:800,height:650}));
test("upper left expansion stops at viewport",()=>assert.deepEqual(resize("nw",-900,-900),{x:0,y:0,width:800,height:650}));
test("single side leaves other dimension untouched",()=>assert.deepEqual(resize("e",70,-900),{x:200,y:150,width:670,height:500}));
test("program max constraints",()=>assert.deepEqual(resize("se",900,900,start,{width:2000,height:1600},windowProfile("Calculator")),{x:200,y:150,width:800,height:720}));
test("initial intrinsic height smaller than preferred minimum does not jump",()=>assert.deepEqual(resize("se",-50,-50,{x:100,y:40,width:500,height:180}),{x:100,y:40,width:450,height:180}));
test("shrinking viewport keeps previously resized box accessible",()=>assert.deepEqual(fitWindowBox(start,{width:380,height:300},limits),{x:0,y:0,width:380,height:300}));
test("dragged resized box is clamped without changing dimensions",()=>assert.deepEqual(fitWindowBox({...start,x:800,y:900},bounds,limits),{x:400,y:300,width:600,height:500}));
test("all 18 discovered programs have explicit valid sizing profiles",()=>{assert.equal(Object.keys(WINDOW_PROFILES).filter(k=>k!=="Sparetime").length,18);for(const p of Object.values(WINDOW_PROFILES)){assert.ok(p.minWidth>0&&p.minHeight>0&&p.maxWidth>=p.minWidth&&p.maxHeight>=p.minHeight);}});
