import { useCallback, useEffect, useState } from "react";

import { api, type Doc } from "@/lib/api";

/** Documents in the Library, refreshed while anything is still indexing. */
export function useLibrary() {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    try {
      const r = await api.listDocs();
      setDocs(r.documents);
      setIssues(r.indexer.errors.map((e) => e.message));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
      setDocs((d) => d ?? []);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .listDocs()
      .then((r) => {
        if (!alive) return;
        setDocs(r.documents);
        setIssues(r.indexer.errors.map((e) => e.message));
      })
      .catch((e: Error) => alive && (setError(e.message), setDocs([])));
    return () => {
      alive = false;
    };
  }, []);

  const indexing = docs?.some((d) => d.state === "indexing");
  useEffect(() => {
    if (!indexing) return;
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [indexing, refresh]);

  const upload = async (files: File[]) => {
    try {
      await api.upload(files);
      await refresh();
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  };

  const remove = async (name: string) => {
    try {
      await api.remove(name);
      setDocs((d) => d?.filter((x) => x.name !== name) ?? null);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  };

  return { docs, error, issues, upload, remove };
}
