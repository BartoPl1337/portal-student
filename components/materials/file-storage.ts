export type Entry = { id: number; file: File; added: number };

export function readFiles(
  owner: string,
  change?: (store: IDBObjectStore) => void,
) {
  return new Promise<Entry[]>((resolve, reject) => {
    const request = indexedDB.open("student-files-v1:" + owner, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("files", {
        keyPath: "id",
        autoIncrement: true,
      });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("files", change ? "readwrite" : "readonly");
      db.close();
      tx.onabort = () => reject(tx.error);
      const store = tx.objectStore("files");
      try {
        change?.(store);
        const list = store.getAll();
        tx.oncomplete = () => resolve(list.result.reverse());
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
  });
}
