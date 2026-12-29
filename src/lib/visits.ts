export interface Visit {
  type: string;
  url: string;
}

type Change = (visit: Visit) => Visit | null;
type Call = [name: "beforeSend", change: Change];

declare global {
  interface Window {
    va?: (...call: Call) => void;
    vaq?: Call[];
  }
}

const SCRIPT = "/_vercel/insights/script.js";

export function perPage(): Change {
  let last: string | undefined;
  return (visit) => {
    const { origin, pathname } = new URL(visit.url);
    const url = origin + pathname;
    if (url === last) return null;
    last = url;
    return { ...visit, url };
  };
}

export function countVisits() {
  if (document.querySelector(`script[src="${SCRIPT}"]`)) return;
  window.va ??= (...call) => {
    (window.vaq ??= []).push(call);
  };
  window.va("beforeSend", perPage());
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.defer = true;
  document.head.append(script);
}
