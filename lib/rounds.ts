export type Verdict = "correct" | "wrong" | null;

export type Round = {
  id: string;
  createdAt: number;
  guess: string;
  verdict: Verdict;
  video: Blob;
  /** Four JPEG data URLs captured during the take, shown as the strip. */
  frames: string[];
};

const DB_NAME = "charades";
const STORE = "rounds";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = op(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadRounds(): Promise<Round[]> {
  const rounds = await run<Round[]>("readonly", (s) => s.getAll());
  return rounds.sort((a, b) => b.createdAt - a.createdAt);
}

export function saveRound(round: Round): Promise<IDBValidKey> {
  return run("readwrite", (s) => s.put(round));
}

export function clearRounds(): Promise<undefined> {
  return run("readwrite", (s) => s.clear());
}
