const connection = new Promise((resolve, reject) => {
  const request = indexedDB.open("atrium-lite-v1", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("workspace");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
// Files are stored as Blobs together with the associated metadata in a single transaction.
export async function storage(operation, revision, change) {
  const db = await connection;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      "workspace",
      operation === "read" ? "readonly" : "readwrite",
    );
    const store = transaction.objectStore("workspace");
    let result, reason;
    const read = store.get("current");
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () =>
      reject(
        reason || transaction.error || Error("Не удалось сохранить данные."),
      );
    read.onsuccess = () => {
      try {
        const existing = read.result;
        if (operation === "read" || (operation === "init" && existing)) {
          result = existing;
          return;
        }
        if (existing && existing.revision !== revision)
          throw Error(
            "Данные изменены в другой вкладке. Откройте запись заново.",
          );
        if (operation === "backup") {
          store.put(existing, "backup");
          result = existing;
          return;
        }
        const persist = (state) => {
          state.revision = (existing?.revision || 0) + 1;
          delete state.viewer;
          store.put(state, "current");
          result = state;
        };
        if (operation === "restore") {
          const backup = store.get("backup");
          backup.onsuccess = () => {
            if (backup.result) persist(backup.result);
            else {
              reason = Error("Сначала создайте резервную копию.");
              transaction.abort();
            }
          };
          return;
        }
        persist(change(existing));
      } catch (error) {
        reason = error;
        transaction.abort();
      }
    };
  });
}
