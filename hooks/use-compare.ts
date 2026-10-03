"use client";

import { useEffect, useState } from "react";

const KEY = "shahre_sk_compare";

export function useCompare() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    try {
      setIds(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      setIds([]);
    }
  }, []);

  const toggle = (id: number) => {
    setIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id].slice(-4);
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("compare-change"));
      return next;
    });
  };

  return { ids, toggle };
}
