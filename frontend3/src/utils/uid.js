// Gives each list row a stable key while it is being edited (React needs this when rows move around).
let counter = 0;
export const uid = () => `row-${Date.now().toString(36)}-${++counter}`;
