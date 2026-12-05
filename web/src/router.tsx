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

const SITE_ORIGIN = "https://borbor.gadrielgargard.com";

function setMetaTag(attr: "name" | "property", key: string, content: string) {
  let tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function setCanonical(url: string) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", url);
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
    let title =
      "Borbor | Browser Biology Lab for Sequences, Variants & 3D Structures";
    let description =
      "Run FASTA/FASTQ sequence QC, PDB/mmCIF 3D structure inspection, 300/600 DPI journal figure exports, VCF variant summaries, and DNA/protein alignment directly in your browser with zero file uploads.";
    let robots = "index, follow";
    let canonical = `${SITE_ORIGIN}/`;

    if (state.route === "studio") {
      const mod = new URLSearchParams(state.search).get("module");
      const moduleInfo: Record<string, [string, string]> = {
        sequence: [
          "Sequence QC Studio | Borbor",
          "Analyze FASTA, FASTQ, and FASTQ.GZ base composition, GC%, N50/L50, and Phred+33 quality curves locally in your browser.",
        ],
        structure: [
          "3D Protein Structure Studio | Borbor",
          "Inspect PDB and mmCIF coordinates interactively in 3D, audit chains and B-factors, and export 300/600 DPI PNG, TIFF, or SVG journal figures.",
        ],
        vcf: [
          "VCF Variant QC Studio | Borbor",
          "Summarize VCF and VCF.GZ variant classes, biallelic Ti/Tv ratios, filter tags, and chromosome distributions locally in your browser.",
        ],
        align: [
          "Pairwise Sequence Alignment Studio | Borbor",
          "Run Gotoh affine-gap Global, Local, and Semi-global pairwise alignments for DNA/RNA and BLOSUM62 proteins in your browser.",
        ],
      };
      const entry = (mod && moduleInfo[mod]) || [
        "Borbor Studio | Local Sequence, Variant & Structure Lab",
        "Inspect FASTA/FASTQ reads, 3D PDB/mmCIF structures, VCF variants, and pairwise sequence alignments locally on your device.",
      ];
      title = entry[0];
      description = entry[1];
      canonical =
        mod && moduleInfo[mod]
          ? `${SITE_ORIGIN}/studio?module=${mod}`
          : `${SITE_ORIGIN}/studio`;
    } else if (state.route === "not-found") {
      title = "Page not found | Borbor";
      description =
        "This route does not exist in Borbor. Return to the home page or open Borbor Studio.";
      robots = "noindex, follow";
      canonical = `${SITE_ORIGIN}${state.pathname}`;
    }

    document.title = title;
    setMetaTag("name", "description", description);
    setMetaTag("name", "robots", robots);
    setMetaTag("property", "og:title", title);
    setMetaTag("property", "og:description", description);
    setMetaTag("property", "og:url", canonical);
    setMetaTag("name", "twitter:title", title);
    setMetaTag("name", "twitter:description", description);
    setCanonical(canonical);
  }, [state.route, state.search, state.pathname]);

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
