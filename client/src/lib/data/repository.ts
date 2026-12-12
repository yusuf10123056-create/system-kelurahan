"use client";

import { useMemo } from "react";
import {
  useAppStore,
  type CollectionKey,
  type DataCollections,
} from "@/lib/store/useAppStore";
import type { BaseEntity } from "@/lib/types/models";

export interface ListQuery<T> {
  filter?: (item: T) => boolean;
  sort?: (a: T, b: T) => number;
}

export type CreateInput<T extends BaseEntity> = Omit<
  T,
  "id" | "dibuat_pada" | "diubah_pada"
>;

export type UpdateInput<T extends BaseEntity> = Partial<
  Omit<T, "id" | "dibuat_pada" | "diubah_pada">
>;

export interface Repository<T extends BaseEntity> {
  readonly key: CollectionKey;
  list: (query?: ListQuery<T>) => T[];
  getById: (id: string) => T | undefined;
  create: (input: CreateInput<T>) => T;
  update: (id: string, input: UpdateInput<T>) => T | undefined;
  remove: (id: string) => boolean;
  useList: (query?: ListQuery<T>) => T[];
  useGetById: (id: string | undefined | null) => T | undefined;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Pabrik repositori generik di atas Zustand store.
 * Halaman hanya boleh mengakses data melalui modul lib/data/* ini.
 * Pada tahap produksi, implementasi internal dapat diganti panggilan API.
 */
export function createStoreRepository<K extends CollectionKey>(
  key: K
): Repository<DataCollections[K][number] & BaseEntity> {
  type Item = DataCollections[K][number] & BaseEntity;

  const list = (query?: ListQuery<Item>): Item[] => {
    const raw = useAppStore.getState().collections[key] as Item[];
    let result = query?.filter ? raw.filter(query.filter) : [...raw];
    if (query?.sort) {
      result = [...result].sort(query.sort);
    }
    return result;
  };

  const getById = (id: string): Item | undefined => {
    const raw = useAppStore.getState().collections[key] as Item[];
    return raw.find((item) => item.id === id);
  };

  const create = (input: CreateInput<Item>): Item => {
    const now = new Date().toISOString();
    const created = {
      ...input,
      id: generateId(),
      dibuat_pada: now,
      diubah_pada: now,
    } as Item;

    useAppStore.getState().setCollectionItems(key, (prev) => [
      ...(prev as Item[]),
      created,
    ] as DataCollections[K]);

    return created;
  };

  const update = (id: string, input: UpdateInput<Item>): Item | undefined => {
    let updatedItem: Item | undefined;
    const now = new Date().toISOString();

    useAppStore.getState().setCollectionItems(key, (prev) =>
      (prev as Item[]).map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          ...input,
          diubah_pada: now,
        } as Item;
        return updatedItem;
      }) as DataCollections[K]
    );

    return updatedItem;
  };

  const remove = (id: string): boolean => {
    const before = useAppStore.getState().collections[key].length;
    useAppStore.getState().setCollectionItems(key, (prev) =>
      (prev as Item[]).filter((item) => item.id !== id) as DataCollections[K]
    );
    const after = useAppStore.getState().collections[key].length;
    return after < before;
  };

  const useList = (query?: ListQuery<Item>): Item[] => {
    const raw = useAppStore((state) => state.collections[key]) as Item[];
    return useMemo(() => {
      let result = query?.filter ? raw.filter(query.filter) : [...raw];
      if (query?.sort) {
        result = [...result].sort(query.sort);
      }
      return result;
    }, [raw, query]);
  };

  const useGetById = (id: string | undefined | null): Item | undefined => {
    const raw = useAppStore((state) => state.collections[key]) as Item[];
    return useMemo(() => {
      if (!id) return undefined;
      return raw.find((item) => item.id === id);
    }, [raw, id]);
  };

  return {
    key,
    list,
    getById,
    create,
    update,
    remove,
    useList,
    useGetById,
  };
}
