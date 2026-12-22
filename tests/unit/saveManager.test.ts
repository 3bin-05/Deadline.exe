import { describe, expect, it } from 'vitest';
import {
  BACKUP_SAVE_KEY,
  PRIMARY_SAVE_KEY,
  readSaveFromStorage,
  type StorageLike,
  validateSavePayload,
  writeSaveToStorage,
} from '../../src/persistence/saveManager';
import { SAVE_SCHEMA_VERSION, type SaveFilePayload } from '../../src/schemas/saveSchema';
import { INITIAL_RESOURCES } from '../../src/game/systems/ResourceSystem';
import { createInitialTasks } from '../../src/game/systems/TaskSystem';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

function makeSampleSave(): SaveFilePayload {
  return {
    version: SAVE_SCHEMA_VERSION,
    savedAt: 1700000000000,
    campaignMode: 'three_day',
    difficulty: 'balanced',
    campaignSeed: 12345,
    rngState: 98765,
    totalMinutes: 540,
    currentScene: 'campus',
    playerPosition: { x: 300, y: 220 },
    resources: { ...INITIAL_RESOURCES, energy: 72 },
    tasks: createInitialTasks('three_day'),
    scheduledEvents: [],
    activeLectureId: null,
    attendedLectureIds: [],
    cooldowns: {},
    eventCooldowns: {},
    eventCounts: {},
    eventHistory: [],
    lastEventTriggeredAt: 420,
    storyFlags: ['planned_day_1'],
    relationships: { arjun: 65 },
    phoneNotifications: [],
    focusModeEnabled: false,
    wellBeingWeightedSum: 800,
    wellBeingTrackedMinutes: 10,
    delegatedCount: 0,
    plannedAheadFlags: 1,
    decisions: ['Started early.'],
  };
}

describe('Phase 9 save system and schema validation', () => {
  it('writes, reads, rotates backup, and recovers from corrupted primary save', () => {
    const storage = createMemoryStorage();
    const first = makeSampleSave();
    expect(writeSaveToStorage(first, storage)).toBe(true);

    const second = { ...first, totalMinutes: 615 };
    expect(writeSaveToStorage(second, storage)).toBe(true);

    const normalRead = readSaveFromStorage(storage);
    expect(normalRead.recoveredFromBackup).toBe(false);
    expect(normalRead.save?.totalMinutes).toBe(615);

    // Corrupt primary save and verify backup recovery
    storage.setItem(PRIMARY_SAVE_KEY, '{corrupt json!!!');
    const recovered = readSaveFromStorage(storage);
    expect(recovered.recoveredFromBackup).toBe(true);
    expect(recovered.save?.totalMinutes).toBe(540);
    expect(storage.getItem(BACKUP_SAVE_KEY)).toBeTruthy();
  });

  it('migrates legacy unversioned payloads and handles unavailable storage safely', () => {
    const sample = makeSampleSave();
    const unversioned = { ...sample } as Record<string, unknown>;
    delete unversioned.version;
    const migrated = validateSavePayload(unversioned);
    expect(migrated?.version).toBe(SAVE_SCHEMA_VERSION);

    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };
    expect(writeSaveToStorage(sample, throwingStorage)).toBe(false);
    expect(readSaveFromStorage(null).save).toBeNull();
  });
});
