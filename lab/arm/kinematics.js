// Planar two-link arm. Lengths in metres, angles in radians. World y points up.
(function(root) {
  'use strict';
  const tolerance = 1e-10;
  function lengths(a, b) {
    if (![a,b].every(v => Number.isFinite(v) && v >= .001 && v <= 10)) {
      throw new RangeError('Each link must be between 0.001 and 10 metres');
    }
  }
  function forward(a,b,q1,q2) {
    lengths(a,b);
    if (![q1,q2].every(Number.isFinite)) throw new TypeError('Expected finite angles');
    const elbow = {x:a*Math.cos(q1),y:a*Math.sin(q1)};
    const tip = {x:elbow.x+b*Math.cos(q1+q2),y:elbow.y+b*Math.sin(q1+q2)};
    return {elbow,tip};
  }
  function solve(a,b,x,y,sign=1) {
    lengths(a,b);
    if (![x,y].every(Number.isFinite) || ![-1,1].includes(sign)) {
      throw new RangeError('Expected finite coordinates and a sign of +1 or -1');
    }
    const d = Math.hypot(x,y);
    const inner = Math.abs(a-b), outer = a+b;
    if (d < inner - tolerance || d > outer + tolerance) {
      return {reachable:false,reason:d < inner ? 'inside':'outside',inner,outer};
    }
    const cosine = (d*d-a*a-b*b)/(2*a*b);
    // At full extension or fold, round-off may put the cosine just outside [-1, 1].
    const folded = Math.abs(d-inner) <= tolerance;
    const extended = Math.abs(d-outer) <= tolerance;
    const q2 = sign*(extended ? 0 : folded ? Math.PI : Math.acos(Math.min(1,Math.max(-1,cosine))));
    const freeBase = d === 0 && a === b;
    // Equal links over the base admit infinitely many q1 values. Choose zero.
    const q1 = freeBase ? 0 : Math.atan2(y,x) - Math.atan2(b*Math.sin(q2),a+b*Math.cos(q2));
    const {elbow, tip} = forward(a,b,q1,q2);
    return {reachable:true,inner,outer,q1,q2,elbow,tip,freeBase,
            singular:folded || extended,det:a*b*Math.sin(q2),
            error:Math.hypot(tip.x-x,tip.y-y)};
  }
  const api = {forward,solve};
  if (typeof module !== 'undefined') module.exports=api;
  else root.arm=api;
})(globalThis);
