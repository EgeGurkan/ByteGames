// Shared Okey / 101 Okey rules: meld validation and an exact hand solver.
//
// Rules implemented:
//  - Per (set): 3-4 tiles of the same number, all different colours.
//  - Seri (run): 3+ consecutive tiles of one colour. 1 may be low (1-2-3) or high (12-13-1),
//    but a run never wraps around (13-1-2 is not valid).
//  - The okey tile (indicator colour, indicator number + 1) is a joker that can stand for any tile.
//  - The two false jokers (sahte okey) are not jokers: they play as the okey tile's own colour & number.

export function okTileValue(tile, okeyDef) {
  if (tile.fake) return { color: okeyDef.color, num: okeyDef.num, wild: false };
  if (tile.color === okeyDef.color && tile.num === okeyDef.num) return { color: 'wild', num: 0, wild: true };
  return { color: tile.color, num: tile.num, wild: false };
}

// Validate a meld as laid out (order-independent). Returns { ok, points, kind }.
export function okCheckMeld(tiles, okeyDef) {
  if (!tiles || tiles.length < 3) return { ok: false, points: 0 };
  const eff = tiles.map((t) => okTileValue(t, okeyDef));
  const real = eff.filter((e) => !e.wild);
  const wilds = eff.length - real.length;
  if (!real.length) return { ok: false, points: 0 };

  // Set
  if (tiles.length <= 4 && real.every((e) => e.num === real[0].num)) {
    const cols = new Set(real.map((e) => e.color));
    if (cols.size === real.length) return { ok: true, points: real[0].num * tiles.length, kind: 'set' };
  }

  // Run
  if (real.every((e) => e.color === real[0].color) && tiles.length <= 13) {
    for (const aceHigh of [false, true]) {
      const vals = real.map((e) => (aceHigh && e.num === 1 ? 14 : e.num)).sort((a, b) => a - b);
      if (new Set(vals).size !== vals.length) continue;
      const span = vals[vals.length - 1] - vals[0] + 1;
      const gaps = span - vals.length;
      if (gaps > wilds) continue;
      // Spare jokers extend the run at the ends; it must still fit in 1..14
      const extra = wilds - gaps;
      let lo = vals[0];
      let hi = vals[vals.length - 1];
      let rest = extra;
      while (rest > 0 && hi < 14) { hi++; rest--; }
      while (rest > 0 && lo > 1) { lo--; rest--; }
      if (rest > 0) continue;
      if (lo === 1 && hi === 14) continue;
      let points = 0;
      for (let v = lo; v <= hi; v++) points += v === 14 ? 1 : v;
      return { ok: true, points, kind: 'run' };
    }
  }
  return { ok: false, points: 0 };
}

// Exact solver: partitions `tiles` into melds + deadwood.
// objective 'count' maximises tiles placed (then points); 'points' maximises meld points (then tiles).
export function okSolve(tiles, okeyDef, objective = 'count') {
  const normals = [];
  const wilds = [];
  for (const t of tiles) {
    const e = okTileValue(t, okeyDef);
    if (e.wild) wilds.push(t);
    else normals.push({ tile: t, color: e.color, num: e.num });
  }
  const order = { red: 0, black: 1, blue: 2, gold: 3 };
  normals.sort((a, b) => (order[a.color] ?? 9) - (order[b.color] ?? 9) || a.num - b.num);
  const n = normals.length;
  const memo = new Map();
  const better = (a, b) => {
    if (!b) return true;
    if (objective === 'points') return a.points > b.points || (a.points === b.points && a.used > b.used);
    return a.used > b.used || (a.used === b.used && a.points > b.points);
  };

  // Find a remaining normal (by index) with colour/number, excluding indices in `taken`
  const findIdx = (mask, color, num, taken) => {
    for (let j = 0; j < n; j++) {
      if (!(mask & (1 << j)) || taken.includes(j)) continue;
      if (normals[j].color === color && normals[j].num === num) return j;
    }
    return -1;
  };

  const solve = (mask, w) => {
    if (mask === 0) return { used: 0, points: 0, melds: [] };
    const key = mask * 4 + w;
    if (memo.has(key)) return memo.get(key);
    let i = 0;
    while (!(mask & (1 << i))) i++;
    const me = normals[i];
    const without = mask & ~(1 << i);

    // Option: tile i stays as deadwood
    let best = solve(without, w);

    const consider = (idxs, wildCount, points) => {
      let m = mask;
      for (const j of idxs) m &= ~(1 << j);
      const sub = solve(m, w - wildCount);
      const cand = {
        used: sub.used + idxs.length + wildCount,
        points: sub.points + points,
        melds: null,
        _sub: sub,
        _meld: { idxs, wildCount },
      };
      if (better(cand, best)) best = cand;
    };

    // Sets containing tile i
    const otherCols = ['red', 'black', 'blue', 'gold'].filter((c) => c !== me.color);
    const colIdx = otherCols.map((c) => findIdx(without, c, me.num, []));
    for (let sub = 0; sub < 8; sub++) {
      const idxs = [i];
      let okSub = true;
      for (let k = 0; k < 3; k++) {
        if (sub & (1 << k)) {
          if (colIdx[k] < 0) { okSub = false; break; }
          idxs.push(colIdx[k]);
        }
      }
      if (!okSub) continue;
      for (let wc = 0; wc <= w; wc++) {
        const size = idxs.length + wc;
        if (size < 3 || size > 4) continue;
        consider(idxs, wc, me.num * size);
      }
    }

    // Runs containing tile i
    const positions = me.num === 1 ? [1, 14] : [me.num];
    for (const v of positions) {
      for (let s = Math.max(1, v - 12); s <= v; s++) {
        const idxs = [i];
        let wc = 0;
        let pts = me.num;
        // grow the run downward-fixed start s, upward end e
        for (let x = s; x < v; x++) {
          const j = findIdx(without, me.color, x === 14 ? 1 : x, idxs);
          if (j >= 0) idxs.push(j); else wc++;
          pts += x === 14 ? 1 : x;
        }
        if (wc > w) continue;
        let e = v;
        let curIdxs = [...idxs];
        let curWc = wc;
        let curPts = pts;
        while (true) {
          const len = e - s + 1;
          if (len >= 3 && !(s === 1 && e === 14)) consider(curIdxs, curWc, curPts);
          if (e >= 14 || len >= 13) break;
          e++;
          if (s === 1 && e === 14) break;
          const j = findIdx(without, me.color, e === 14 ? 1 : e, curIdxs);
          if (j >= 0) curIdxs = [...curIdxs, j]; else curWc++;
          if (curWc > w) break;
          curPts += e === 14 ? 1 : e;
        }
      }
    }

    memo.set(key, best);
    return best;
  };

  const fullMask = n === 0 ? 0 : 2 ** n - 1;
  const root = solve(fullMask, wilds.length);

  // Reconstruct melds. A node whose meld starts at the lowest remaining tile is a meld at this
  // level; otherwise that tile was left as deadwood and the node describes the remaining tiles.
  const melds = [];
  const usedTiles = new Set();
  let node = root;
  let mask = fullMask;
  const wildPool = [...wilds];
  while (mask && node) {
    let i = 0;
    while (!(mask & (1 << i))) i++;
    if (node._meld && node._meld.idxs[0] === i) {
      const grp = node._meld.idxs.map((j) => normals[j].tile);
      for (let k = 0; k < node._meld.wildCount; k++) grp.push(wildPool.pop());
      grp.forEach((t) => usedTiles.add(t));
      melds.push(grp);
      for (const j of node._meld.idxs) mask &= ~(1 << j);
      node = node._sub;
    } else {
      mask &= ~(1 << i);
    }
  }
  for (const grp of melds) okSortMeld(grp, okeyDef);
  const deadwood = tiles.filter((t) => !usedTiles.has(t));
  return { melds, deadwood, used: root.used, points: root.points };
}

// Order a meld for display (runs ascending, jokers placed in their gaps)
export function okSortMeld(grp, okeyDef) {
  const eff = (t) => okTileValue(t, okeyDef);
  const real = grp.filter((t) => !eff(t).wild);
  const wild = grp.filter((t) => eff(t).wild);
  const isSet = real.every((t) => eff(t).num === eff(real[0]).num) && grp.length <= 4 && new Set(real.map((t) => eff(t).color)).size === real.length;
  if (isSet) { grp.splice(0, grp.length, ...real, ...wild); return; }
  const hasHighAce = real.some((t) => eff(t).num >= 12) && real.some((t) => eff(t).num === 1) && !real.some((t) => eff(t).num === 2);
  const val = (t) => (hasHighAce && eff(t).num === 1 ? 14 : eff(t).num);
  real.sort((a, b) => val(a) - val(b));
  const out = [];
  for (let k = 0; k < real.length; k++) {
    out.push(real[k]);
    if (k < real.length - 1) for (let v = val(real[k]) + 1; v < val(real[k + 1]); v++) out.push(wild.pop());
  }
  out.push(...wild);
  grp.splice(0, grp.length, ...out);
}

// Pairs (çift): two identical tiles (same colour & number); a joker pairs with any single.
export function okPairs(tiles, okeyDef) {
  const groups = new Map();
  const wilds = [];
  for (const t of tiles) {
    const e = okTileValue(t, okeyDef);
    if (e.wild) { wilds.push(t); continue; }
    const k = e.color + ':' + e.num;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }
  const pairs = [];
  const singles = [];
  for (const list of groups.values()) {
    while (list.length >= 2) pairs.push([list.pop(), list.pop()]);
    if (list.length) singles.push(list.pop());
  }
  singles.sort((a, b) => okTileValue(b, okeyDef).num - okTileValue(a, okeyDef).num);
  while (wilds.length && singles.length) pairs.push([singles.shift(), wilds.pop()]);
  while (wilds.length >= 2) pairs.push([wilds.pop(), wilds.pop()]);
  return { pairs, leftovers: [...singles, ...wilds] };
}

// Points a tile is worth in 101 (jokers count as 0 when left in hand here; callers may double them)
export function okFaceValue(tile, okeyDef) {
  const e = okTileValue(tile, okeyDef);
  return e.wild ? okeyDef.num : e.num;
}

// ---- Rack slot layout (visual only) -------------------------------------
// The rack stays a dense tile list for the rules; `p.slots` maps tile ids to
// grid positions so players can group tiles side by side and leave gaps.
export function okSyncSlots(p, size) {
  const ids = new Set(p.rack.map((t) => t.id));
  const slots = Array.isArray(p.slots) ? p.slots.map((id) => (id != null && ids.has(id) ? id : null)) : [];
  while (slots.length < size) slots.push(null);
  const placed = new Set(slots.filter((x) => x != null));
  for (const t of p.rack) {
    if (placed.has(t.id)) continue;
    let i = -1;
    for (let k = slots.length - 1; k >= 0; k--) {
      if (slots[k] != null) { i = k + 1; break; }
    }
    if (i < 0 || i >= slots.length || slots[i] != null) i = slots.indexOf(null);
    if (i < 0) { slots.push(null); i = slots.length - 1; }
    slots[i] = t.id;
  }
  p.slots = slots;
  return slots;
}

export function okPackSlots(p) {
  p.slots = p.rack.map((t) => t.id);
}

// Handle a tap on rack slot `si`. `sel` is the selected rack index (or null).
// Returns the new selected rack index.
export function okTapSlot(p, si, sel, size) {
  const slots = okSyncSlots(p, size);
  const id = slots[si];
  const rackIdx = id != null ? p.rack.findIndex((t) => t.id === id) : -1;
  if (sel === null) return rackIdx >= 0 ? rackIdx : null;
  if (rackIdx === sel) return null;
  const selSlot = slots.indexOf(p.rack[sel]?.id);
  if (selSlot < 0) return null;
  slots[selSlot] = id != null ? id : null;
  slots[si] = p.rack[sel].id;
  return null;
}
