"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api, describeError } from "@/lib/api";
import type { Asset, Network, Wallet } from "@/lib/types";

type Entry<T> = { key: string; path: string; data?: T; error?: string; status?: number };

export function useApi<T>(path: string | null) {
  const [tick, setTick] = useState(0);
  const [entry, setEntry] = useState<Entry<T> | null>(null);
  const key = `${path ?? ""}#${tick}`;

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    api<T>(path)
      .then((data) => {
        if (!cancelled) setEntry({ key, path, data });
      })
      .catch((err) => {
        if (!cancelled) {
          setEntry({
            key,
            path,
            error: describeError(err).message ?? "Request failed",
            status: err instanceof ApiError ? err.status : undefined,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [path, key]);

  const current = entry && entry.key === key ? entry : null;
  // After a reload of the same path, keep showing the previous result until the new one lands.
  const stale = entry && entry.path === path ? entry : null;
  const shown = current ?? stale;
  const reload = useCallback(() => setTick((t) => t + 1), []);

  return {
    data: shown?.data,
    error: current?.error,
    status: current?.status,
    loading: path !== null && current === null && stale === null,
    refreshing: path !== null && current === null && stale !== null,
    reload,
  };
}

export function useReferenceData() {
  const assets = useApi<{ data: Asset[] }>("/assets");
  const networks = useApi<{ data: Network[] }>("/networks");
  const wallets = useApi<{ data: Wallet[] }>("/wallets");

  return {
    loading: assets.loading || networks.loading || wallets.loading,
    error: assets.error ?? networks.error ?? wallets.error,
    data:
      assets.data && networks.data && wallets.data
        ? { assets: assets.data.data, networks: networks.data.data, wallets: wallets.data.data }
        : undefined,
    reloadWallets: wallets.reload,
  };
}