// The app lives in the browser: IndexedDB, Web Workers, Pyodide. Pages are
// prerendered as empty shells and rendered on the client.
export const ssr = false;
export const prerender = true;
export const trailingSlash = 'ignore';
