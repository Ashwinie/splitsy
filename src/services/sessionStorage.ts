import type { SignedInData } from '../store/authEvent';

/** Where the signed-in session lives between launches. Keychain later. */
export interface SessionStorage {
  load(): Promise<SignedInData | null>;
  save(data: SignedInData): Promise<void>;
  clear(): Promise<void>;
}

export const createMemoryStorage = (): SessionStorage => {
  let saved: SignedInData | null = null;
  return {
    async load() {
      return saved;
    },
    async save(data) {
      saved = data;
    },
    async clear() {
      saved = null;
    },
  };
};
