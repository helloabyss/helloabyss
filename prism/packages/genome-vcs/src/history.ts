/** Minimal commit-graph helpers; storage-agnostic. */
export interface CommitLike {
  id: string;
  parentIds: string[];
}

export function ancestors(commits: Map<string, CommitLike>, start: string): Set<string> {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const p of commits.get(id)?.parentIds ?? []) stack.push(p);
  }
  return seen;
}

/** Nearest common ancestor (breadth-first from `b`). Null if histories are unrelated. */
export function mergeBase(commits: Map<string, CommitLike>, a: string, b: string): string | null {
  const ofA = ancestors(commits, a);
  const queue = [b];
  const seen = new Set<string>();
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    if (ofA.has(id)) return id;
    for (const p of commits.get(id)?.parentIds ?? []) queue.push(p);
  }
  return null;
}

/** True when `ancestor` is reachable from `descendant` (fast-forward possible). */
export function isAncestor(commits: Map<string, CommitLike>, ancestor: string, descendant: string): boolean {
  return ancestors(commits, descendant).has(ancestor);
}
