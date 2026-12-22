import {
  MetaProgressSchema,
  SAVE_SCHEMA_VERSION,
  SaveFileSchema,
  type MetaProgressPayload,
  type SaveFilePayload,
} from '../schemas/saveSchema';

export const PRIMARY_SAVE_KEY = 'deadline_exe_save_v1';
export const BACKUP_SAVE_KEY = 'deadline_exe_save_backup_v1';
export const META_STORAGE_KEY = 'deadline_exe_meta_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function migrateSavePayload(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const record = raw as Record<string, unknown>;
  // Future version migrations hook here cleanly
  if (record.version === undefined) {
    return { ...record, version: SAVE_SCHEMA_VERSION };
  }
  return raw;
}

export function validateSavePayload(raw: unknown): SaveFilePayload | null {
  const migrated = migrateSavePayload(raw);
  const parsed = SaveFileSchema.safeParse(migrated);
  return parsed.success ? parsed.data : null;
}

export function writeSaveToStorage(
  payload: SaveFilePayload,
  storage: StorageLike | null = getBrowserStorage()
): boolean {
  if (!storage) return false;
  const validated = SaveFileSchema.safeParse(payload);
  if (!validated.success) return false;

  const serialized = JSON.stringify(validated.data);
  try {
    const existingRaw = storage.getItem(PRIMARY_SAVE_KEY);
    if (existingRaw) {
      // Preserve last-known-good save as backup only if it parses cleanly
      try {
        const parsedPrev = validateSavePayload(JSON.parse(existingRaw));
        if (parsedPrev) {
          storage.setItem(BACKUP_SAVE_KEY, existingRaw);
        }
      } catch {
        // Ignore corrupt previous primary when rotating
      }
    }
    storage.setItem(PRIMARY_SAVE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function readSaveFromStorage(storage: StorageLike | null = getBrowserStorage()): {
  save: SaveFilePayload | null;
  recoveredFromBackup: boolean;
} {
  if (!storage) return { save: null, recoveredFromBackup: false };

  const tryParse = (key: string): SaveFilePayload | null => {
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      return validateSavePayload(JSON.parse(raw));
    } catch {
      return null;
    }
  };

  const primary = tryParse(PRIMARY_SAVE_KEY);
  if (primary) {
    return { save: primary, recoveredFromBackup: false };
  }

  const backup = tryParse(BACKUP_SAVE_KEY);
  if (backup) {
    return { save: backup, recoveredFromBackup: true };
  }

  return { save: null, recoveredFromBackup: false };
}

export function hasValidSaveInStorage(storage: StorageLike | null = getBrowserStorage()): boolean {
  return readSaveFromStorage(storage).save !== null;
}

export function clearSaveInStorage(storage: StorageLike | null = getBrowserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(PRIMARY_SAVE_KEY);
    storage.removeItem(BACKUP_SAVE_KEY);
  } catch {
    // Ignore storage unavailable errors
  }
}

export function saveMetaProgress(
  meta: MetaProgressPayload,
  storage: StorageLike | null = getBrowserStorage()
): boolean {
  if (!storage) return false;
  const parsed = MetaProgressSchema.safeParse(meta);
  if (!parsed.success) return false;
  try {
    storage.setItem(META_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

export function loadMetaProgress(
  storage: StorageLike | null = getBrowserStorage()
): MetaProgressPayload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = MetaProgressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleDebouncedSave(getPayload: () => SaveFilePayload, delayMs = 600): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    writeSaveToStorage(getPayload());
  }, delayMs);
}
