"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export type Child = {
  id: string;
  displayName: string;
  className: string;
  ageGroup: "middle" | "high";
  process: { active: boolean; step: number; label: string };
};

export type ChildrenResponse = { steps: string[]; children: Child[] };

export function useChildren() {
  const [data, setData] = useState<ChildrenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    api<ChildrenResponse>("/parent/children").then(setData).catch((e) => setError((e as Error).message));
  }, []);
  useEffect(load, [load]);
  return { data, error, reload: load };
}

export type GuideSection = { title: string; kind: "bullets" | "do" | "dont"; items: string[] };
export type Guide = { id: string; title: string; summary: string | null; durationMin: number; body: { intro?: string; sections: GuideSection[] } };

export type Message = { id: string; body: string; mine: boolean; createdAt: string; readAt: string | null };
export type Thread = { with: { id: string; displayName: string; role: string } | null; messages: Message[] };
