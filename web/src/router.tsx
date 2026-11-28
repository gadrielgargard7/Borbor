import { useCallback, useEffect, useState } from "react";

export type AppRoute = "landing" | "studio" | "not-found";

export interface RouteState {
  pathname: string;
  search: string;
  hash: string;
  route: AppRoute;
}

function parseLocation(): RouteState {
  const { pathname, search, hash } = window.location;
  const normalized = pathname.replace(/\/+$/, "") || "/";
  let route: AppRoute = "not-found";
  if (normalized === "/" || normalized === "") route = "landing";
  else if (normalized === "/studio") route = "studio";
  return { pathname: normalized, search, hash, route };
}

export function scrollToAnchor(hash: string) {
  const id = hash.replace(/^#/, "");
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 100;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

export function useAppRouter() {
  const [state, setState] = useState<RouteState>(parseLocation);

  useEffect(() => {
    const onPopState = () => {
      setState(parseLocation());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (state.route === "landing") {
      document.title = "Borbor | Local-first Sequence and Structure Analysis";
    } else if (state.route === "studio") {
      document.title = "Borbor Studio | Local Scientific Analysis";
    } else {
      document.title = "Page not found | Borbor";
    }
  }, [state.route]);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const nextPath = url.pathname.replace(/\/+$/, "") || "/";
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    const full = `${nextPath}${url.search}${url.hash}`;

    if (full !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.pushState(null, "", full);
    }

    const parsed = parseLocation();
    setState(parsed);

    if (url.hash) {
      if (nextPath === currentPath) {
        scrollToAnchor(url.hash);
      } else {
        requestAnimationFrame(() => {
          setTimeout(() => scrollToAnchor(url.hash), 60);
        });
      }
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  return { ...state, navigate };
}
