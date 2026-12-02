// While a script run is still streaming, the previous run's elements stay on screen (dimmed)
// until they are replaced. mergeStale() reproduces that for partial snapshots.

export function mergeStale(fresh, previous) {
  if (!fresh) return previous || null;
  if (!previous || previous.id !== fresh.id) return fresh;
  const oldById = new Map(previous.c.map((c) => [c.id, c]));
  const children = fresh.c.map((child) => mergeStale(child, oldById.get(child.id)));
  const seen = new Set(fresh.c.map((c) => c.id));
  let lastMatched = -1;
  previous.c.forEach((c, i) => {
    if (seen.has(c.id)) lastMatched = i;
  });
  const tail = previous.c.slice(lastMatched + 1).filter((c) => !seen.has(c.id)).map(markStale);
  return { ...fresh, c: [...children, ...tail] };
}

function markStale(node) {
  return { ...node, stale: true };
}

export function mergeTree(fresh, previous) {
  if (!previous) return fresh;
  return {
    ...fresh,
    main: mergeStale(fresh.main, previous.main),
    sidebar: mergeStale(fresh.sidebar, previous.sidebar),
  };
}

export function findNode(node, predicate) {
  if (!node) return null;
  if (predicate(node)) return node;
  for (const c of node.c || []) {
    const hit = findNode(c, predicate);
    if (hit) return hit;
  }
  return null;
}
