"use client";

import { useEffect, useState } from "react";

const KEY = "shahre_sk_compare";

export function useCompare() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    let stored: number[] = [];
    try {
      stored = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    } catch {
      stored = [];
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- لیست مقایسه در localStorage است و فقط بعد از mount خواندنی می‌شود؛ lazy-init باعث hydration mismatch می‌شود
    setIds(stored);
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
