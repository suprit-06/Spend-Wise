let clerkStorageId;
const listeners = new Set();

export function getClerkStorageId() {
  return clerkStorageId;
}

export function setClerkStorageId(userId) {
  if (clerkStorageId === userId) return;
  clerkStorageId = userId;
  listeners.forEach((listener) => listener());
}

export function subscribeClerkStorage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
