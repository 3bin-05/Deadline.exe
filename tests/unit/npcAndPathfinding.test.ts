import { describe, expect, it } from 'vitest';
import {
  findPathAStar,
  getPathCacheSize,
  invalidatePathCache,
  type NavGrid,
} from '../../src/game/algorithms/pathfinding';
import { buildNPCDialogue, getAllNPCs, getNPCsInScene } from '../../src/game/systems/NPCSystem';
import { useGameStore } from '../../src/store/gameStore';

describe('Phase 6 A* pathfinding and NPC behavior', () => {
  it('routes around obstacles using A* and bounds/invalidates path cache', () => {
    invalidatePathCache();
    const blocked = new Set(['2,0', '2,1', '2,2', '2,3']);
    const grid: NavGrid = {
      mapKey: 'test_grid',
      version: 1,
      width: 6,
      height: 5,
      isWalkable: (x, y) => !blocked.has(`${x},${y}`),
    };

    const path = findPathAStar(grid, { x: 0, y: 1 }, { x: 4, y: 1 });
    expect(path.length).toBeGreaterThan(5);
    expect(path[0]).toEqual({ x: 0, y: 1 });
    expect(path[path.length - 1]).toEqual({ x: 4, y: 1 });
    for (const pt of path) {
      expect(blocked.has(`${pt.x},${pt.y}`)).toBe(false);
    }

    expect(getPathCacheSize()).toBe(1);
    invalidatePathCache('test_grid');
    expect(getPathCacheSize()).toBe(0);
  });

  it('schedules at least 5 named NPCs across campus scenes by time of day', () => {
    expect(getAllNPCs().length).toBeGreaterThanOrEqual(5);
    const campusMorning = getNPCsInScene('campus', 8 * 60).map((x) => x.npc.id);
    expect(campusMorning).toContain('arjun');
    expect(campusMorning).toContain('rahul');

    const libraryNoon = getNPCsInScene('library', 13 * 60).map((x) => x.npc.id);
    expect(libraryNoon).toContain('arjun');
    expect(libraryNoon).toContain('maya');
  });

  it('executes NPC dialogue assistance options and updates rapport', () => {
    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'balanced');

    const mayaDlg = buildNPCDialogue('maya', 55, 'library');
    expect(mayaDlg?.options.length).toBeGreaterThan(0);

    useGameStore.getState().openNPCDialogue('maya');
    const beforePrep = useGameStore.getState().resources.academicPrep;
    useGameStore.getState().chooseNPCOption('maya_notes');
    const after = useGameStore.getState();
    expect(after.resources.academicPrep).toBeGreaterThan(beforePrep);
    expect(after.relationships.maya).toBeGreaterThan(55);
    after.closeDialogue();
    expect(useGameStore.getState().activeDialogue).toBeNull();
  });
});
