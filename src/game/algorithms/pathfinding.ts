export interface GridPoint {
  x: number;
  y: number;
}

export interface NavGrid {
  mapKey: string;
  version: number;
  width: number;
  height: number;
  isWalkable: (x: number, y: number) => boolean;
}

interface AStarNode {
  x: number;
  y: number;
  g: number;
  f: number;
  parentKey: string | null;
}

const MAX_CACHE_SIZE = 128;
const pathCache = new Map<string, GridPoint[]>();

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

export function manhattanDistance(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function invalidatePathCache(mapKey?: string): void {
  if (!mapKey) {
    pathCache.clear();
    return;
  }
  const prefix = `${mapKey}:`;
  for (const k of Array.from(pathCache.keys())) {
    if (k.startsWith(prefix)) {
      pathCache.delete(k);
    }
  }
}

export function getPathCacheSize(): number {
  return pathCache.size;
}

export function findPathAStar(
  grid: NavGrid,
  start: GridPoint,
  goal: GridPoint
): GridPoint[] {
  if (
    start.x < 0 ||
    start.y < 0 ||
    start.x >= grid.width ||
    start.y >= grid.height ||
    goal.x < 0 ||
    goal.y < 0 ||
    goal.x >= grid.width ||
    goal.y >= grid.height
  ) {
    return [];
  }

  if (!grid.isWalkable(goal.x, goal.y)) {
    return [];
  }
  if (start.x === goal.x && start.y === goal.y) {
    return [goal];
  }

  const cacheKey = `${grid.mapKey}:${grid.version}:${start.x},${start.y}->${goal.x},${goal.y}`;
  const cached = pathCache.get(cacheKey);
  if (cached) {
    // Refresh insertion order for LRU behavior
    pathCache.delete(cacheKey);
    pathCache.set(cacheKey, cached);
    return cached.map((p) => ({ ...p }));
  }

  const open: AStarNode[] = [
    {
      x: start.x,
      y: start.y,
      g: 0,
      f: manhattanDistance(start, goal),
      parentKey: null,
    },
  ];
  const openMap = new Map<string, AStarNode>([[keyOf(start.x, start.y), open[0]!]]);
  const closed = new Map<string, AStarNode>();

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f || a.g - b.g);
    const current = open.shift()!;
    const currentKey = keyOf(current.x, current.y);
    openMap.delete(currentKey);
    closed.set(currentKey, current);

    if (current.x === goal.x && current.y === goal.y) {
      const path: GridPoint[] = [];
      let cursor: AStarNode | undefined = current;
      while (cursor) {
        path.push({ x: cursor.x, y: cursor.y });
        cursor = cursor.parentKey ? closed.get(cursor.parentKey) : undefined;
      }
      path.reverse();

      if (pathCache.size >= MAX_CACHE_SIZE) {
        const oldest = pathCache.keys().next().value;
        if (oldest !== undefined) pathCache.delete(oldest);
      }
      pathCache.set(cacheKey, path);
      return path.map((p) => ({ ...p }));
    }

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= grid.width || ny >= grid.height) continue;
      if (!grid.isWalkable(nx, ny)) continue;

      const nKey = keyOf(nx, ny);
      if (closed.has(nKey)) continue;

      const tentativeG = current.g + 1;
      const existing = openMap.get(nKey);
      if (!existing) {
        const node: AStarNode = {
          x: nx,
          y: ny,
          g: tentativeG,
          f: tentativeG + manhattanDistance({ x: nx, y: ny }, goal),
          parentKey: currentKey,
        };
        open.push(node);
        openMap.set(nKey, node);
      } else if (tentativeG < existing.g) {
        existing.g = tentativeG;
        existing.f = tentativeG + manhattanDistance({ x: nx, y: ny }, goal);
        existing.parentKey = currentKey;
      }
    }
  }

  return [];
}
