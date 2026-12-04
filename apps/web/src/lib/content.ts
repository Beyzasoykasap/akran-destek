"use client";

import { useCallback, useEffect, useState } from "react";
import type { ContentKind, SceneId } from "@akran/shared";
import { api, post } from "./api";

export type ContentListItem = {
  id: string;
  kind: ContentKind;
  title: string;
  summary: string | null;
  durationMin: number;
  total: number;
  position: number;
  completed: boolean;
  updatedAt: string | null;
};

export type StoryBody = { pages: { text: string; scene?: SceneId; imageHint?: string }[]; questions: { id: string; text: string }[] };
export type ScenarioNode = { text: string; choices?: { text: string; next: string }[]; lesson?: string };
export type ScenarioBody = { start: string; nodes: Record<string, ScenarioNode> };
export type GameBody = { intro?: string; pairs: { situation: string; feeling: string }[] };

export type ContentDetail = {
  id: string;
  kind: ContentKind;
  title: string;
  summary: string | null;
  durationMin: number;
  total: number;
  body: StoryBody | ScenarioBody | GameBody;
  progress: { position: number; completed: boolean; choices: Record<string, unknown> } | null;
};

export function useContentList(kind?: ContentKind) {
  const [items, setItems] = useState<ContentListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    api<ContentListItem[]>(`/content${kind ? `?kind=${kind}` : ""}`)
      .then(setItems)
      .catch((e) => setError((e as Error).message));
  }, [kind]);
  useEffect(load, [load]);
  return { items, error, reload: load };
}

export function useContent(id: string) {
  const [item, setItem] = useState<ContentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<ContentDetail>(`/content/${id}`)
      .then(setItem)
      .catch((e) => setError((e as Error).message));
  }, [id]);
  return { item, error };
}

export function saveProgress(id: string, position: number, completed = false, choices?: Record<string, unknown>) {
  return post<{ position: number; completed: boolean }>(`/content/${id}/progress`, { position, completed, choices });
}

export const KIND_META = {
  story: { label: "Hikâyeler", single: "Hikâye", tagline: "Oku, düşün, yaz.", href: "/ogrenci/hikayeler" },
  scenario: { label: "Senaryolar", single: "Senaryo", tagline: "Seç, sonucunu gör.", href: "/ogrenci/senaryolar" },
  game: { label: "Oyunlar", single: "Oyun", tagline: "Duyguları eşleştir.", href: "/ogrenci/oyunlar" },
} as const;

export type StudentKind = keyof typeof KIND_META;
