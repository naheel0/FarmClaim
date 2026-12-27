"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import { farmsApi, policiesApi, claimsApi } from "@/lib/api";
import { Input } from "@ui-sdk/react/input";
import { Search, Sprout, FileText, MessageSquare, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResultItem {
  kind: "farm" | "policy" | "claim";
  id: string;
  title: string;
  subtitle: string;
  path: string;
}

export function GlobalSearch() {
  const { user, navigate, route } = useApp();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const isAdmin = user?.role === "Admin";
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setOpen(false);
      setQuery("");
      setActiveIndex(-1);
    }, 0);
    return () => clearTimeout(t);
  }, [route.path]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const q = query.trim().toLowerCase();
    if (q.length < 2) return;
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const found = await search(q, isAdmin);
        setResults(found);
        setActiveIndex(-1);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, isAdmin]);

  const onValueChange = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setOpen(false);
    }
  };

  const go = (item: ResultItem) => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
    navigate(item.path);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      go(results[activeIndex]);
    }
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40"
          aria-hidden="true"
        />
        <Input
          value={query}
          onValueChange={onValueChange}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          onKeyDown={onKeyDown}
          aria-label="Search farms, policies and claims"
          placeholder="Search farms, policies, claims…"
          className="fc-ui-input h-11 w-full rounded-full border border-transparent bg-black/[0.035] pl-11 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-black/40 focus:border-emerald-600/25 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
        />
        {loading && (
          <Loader2
            className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-700"
            aria-hidden="true"
          />
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-xl shadow-emerald-950/10">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              No matches found
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto p-1.5">
              {results.map((item, idx) => (
                <li key={`${item.kind}-${item.id}`}>
                  <button
                    type="button"
                    onClick={() => go(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      idx === activeIndex ? "bg-emerald-50" : "hover:bg-black/[0.03]"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                        item.kind === "farm" && "bg-emerald-100 text-emerald-700",
                        item.kind === "policy" && "bg-blue-100 text-blue-700",
                        item.kind === "claim" && "bg-amber-100 text-amber-700"
                      )}
                    >
                      {item.kind === "farm" ? (
                        <Sprout className="h-4 w-4" aria-hidden="true" />
                      ) : item.kind === "policy" ? (
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-medium">{item.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </span>
                    </span>
                    <span className="mt-1 shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {item.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

async function search(q: string, isAdmin: boolean): Promise<ResultItem[]> {
  const farms = await farmsApi.list();
  const policies = await policiesApi.list();
  const claims = await claimsApi.list();

  const result: ResultItem[] = [];

  for (const f of farms) {
    if ((f.name ?? "").toLowerCase().includes(q) || (f.address ?? "").toLowerCase().includes(q)) {
      result.push({
        kind: "farm",
        id: f.id,
        title: f.name ?? "Unnamed farm",
        subtitle: `${f.areaInHectares ?? 0} ha · ${f.address ?? "No address"}`,
        path: isAdmin ? "#" : `/dashboard/farms/${f.id}`,
      });
    }
  }

  for (const p of policies) {
    if (
      (p.policyNumber ?? "").toLowerCase().includes(q) ||
      (p.cropType ?? "").toLowerCase().includes(q) ||
      (p.farmName ?? "").toLowerCase().includes(q)
    ) {
      result.push({
        kind: "policy",
        id: p.id,
        title: `${p.policyNumber ?? "Policy"} · ${p.cropType ?? "Crop"}`,
        subtitle: `${p.farmName ?? ""} · ${p.status ?? ""}`,
        path: isAdmin ? `/admin/policies` : `/dashboard/policies/${p.id}`,
      });
    }
  }

  for (const c of claims) {
    if (c.status.toLowerCase().includes(q) || c.incidentType.toLowerCase().includes(q)) {
      result.push({
        kind: "claim",
        id: c.id,
        title: `${c.incidentType} claim`,
        subtitle: `${c.farmName ?? ""} · ${c.status ?? ""}`,
        path: isAdmin ? `/admin/claims/${c.id}` : `/dashboard/claims/${c.id}`,
      });
    }
  }

  return result;
}
