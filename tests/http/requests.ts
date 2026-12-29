export const PORT = 3917;

const base = `http://127.0.0.1:${PORT}`;

export const get = (path: string, init?: RequestInit) => fetch(`${base}${path}`, { redirect: "manual", ...init });

export const json = async <Answer>(path: string) => (await (await get(path)).json()) as Answer;

export const html = async (path: string) => (await fetch(`${base}${path}`)).text();
