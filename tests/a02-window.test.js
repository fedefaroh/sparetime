import test from "node:test";
import assert from "node:assert/strict";
import { acceptWindowAction, clampWindowOffset, panelPlacement } from "../src/lib/window-geometry.js";
import { getTabStops, tabDestination } from "../src/lib/window-focus.js";

const bounds = {left: 0, top: 0, right: 1000, bottom: 700};
const frame = {left: 200, top: 100, right: 800, bottom: 600};
test("centered frame stays where it is", () => assert.deepEqual(clampWindowOffset({x:0,y:0},frame,bounds),{x:0,y:0}));
test("movement within viewport is preserved", () => assert.deepEqual(clampWindowOffset({x:50,y:-30},frame,bounds),{x:50,y:-30}));
test("left/top drag stops at boundary", () => assert.deepEqual(clampWindowOffset({x:-900,y:-900},frame,bounds),{x:-200,y:-100}));
test("right/bottom drag stops at boundary", () => assert.deepEqual(clampWindowOffset({x:900,y:900},frame,bounds),{x:200,y:100}));
test("resizing recovers stranded frame", () => assert.deepEqual(clampWindowOffset({x:160,y:90},{left:50,top:20,right:650,bottom:520},{left:0,top:0,right:700,bottom:530}),{x:50,y:10}));
test("oversized frame pins to title edge", () => assert.deepEqual(clampWindowOffset({x:42,y:42},{left:10,top:10,right:610,bottom:610},{left:0,top:0,right:320,bottom:400}),{x:-10,y:-10}));
test("nonzero visual viewport origin respected", () => assert.deepEqual(clampWindowOffset({x:-1000,y:-1000},frame,{left:10,top:48,right:1000,bottom:700}),{x:-190,y:-52}));
test("menu remains below when enough space", () => assert.deepEqual(panelPlacement({top:20,bottom:64},bounds),{upward:false,maxHeight:240}));
test("menu opens upwards near bottom", () => assert.deepEqual(panelPlacement({top:610,bottom:654},bounds),{upward:true,maxHeight:240}));
test("menu scrolls inside short viewport", () => assert.deepEqual(panelPlacement({top:20,bottom:64},{top:0,bottom:170}),{upward:false,maxHeight:102}));
test("no negative menu dimensions", () => assert.deepEqual(panelPlacement({top:0,bottom:100},{top:0,bottom:90}),{upward:false,maxHeight:0}));
test("first close accepted", () => assert.equal(acceptWindowAction(null,0),true));
test("rapid duplicate rejected", () => assert.equal(acceptWindowAction(100,699),false));
test("close retry allowed after guard expires", () => assert.equal(acceptWindowAction(100,700),true));
const a={},b={},c={},scope={};
test("dialog initial Tab targets first control", () => assert.equal(tabDestination([a,b,c],scope,false,scope),a));
test("dialog initial Shift+Tab targets last control", () => assert.equal(tabDestination([a,b,c],scope,true,scope),c));
test("forward wraps", () => assert.equal(tabDestination([a,b,c],c,false,scope),a));
test("backward wraps", () => assert.equal(tabDestination([a,b,c],a,true,scope),c));
test("internal native Tab is preserved", () => assert.equal(tabDestination([a,b,c],b,false,scope),null));
test("empty dialog retains focus", () => assert.equal(tabDestination([],scope,false,scope),scope));
test("single control wraps in both directions", () => {assert.equal(tabDestination([a],a,false,scope),a);assert.equal(tabDestination([a],a,true,scope),a);});
test("tab-stop filtering excludes hidden, disabled, inert and negative tabindex, orders positive index", () => {
  const make = (tabIndex, {disabled=false,hidden=false,inert=false,visibility="visible"} = {}) => ({
    tabIndex, matches:()=>disabled, closest:()=>inert, getClientRects:()=>hidden?[]:[{}], visibility,
  });
  const normal=make(0), explicit=make(2), first=make(1), hidden=make(0,{hidden:true}), disabled=make(0,{disabled:true}), inert=make(0,{inert:true}), negative=make(-1), invisible=make(0,{visibility:"hidden"});
  const saved=globalThis.getComputedStyle;
  globalThis.getComputedStyle=(node)=>({visibility:node.visibility});
  try {assert.deepEqual(getTabStops({querySelectorAll:()=>[normal,explicit,hidden,first,disabled,inert,negative,invisible]}),[first,explicit,normal]);}
  finally {if(saved) globalThis.getComputedStyle=saved; else delete globalThis.getComputedStyle;}
});
