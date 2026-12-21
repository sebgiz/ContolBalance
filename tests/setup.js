import "fake-indexeddb/auto";

// Provide minimal navigator/storage polyfill for DataStore helpers.
if (!globalThis.navigator.storage) {
  Object.defineProperty(globalThis.navigator, "storage", {
    value: {
      persist: async () => false,
      persisted: async () => false,
    },
    configurable: true,
  });
}
