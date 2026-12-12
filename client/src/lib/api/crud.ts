import { apiFetch, type ApiResult } from "./http";

export interface ListQuery {
  q?: string;
  rw_id?: string;
  rt_id?: string;
  page?: number;
  size?: number;
  sort?: string;
  order?: "asc" | "desc";
  all?: boolean;
  [key: string]: string | number | boolean | undefined | null;
}

export function createCrudApi<
  TItem,
  TCreate = Partial<TItem>,
  TUpdate = Partial<TItem>,
>(resourcePath: string) {
  return {
    list(query?: ListQuery): Promise<ApiResult<TItem[]>> {
      return apiFetch<TItem[]>(resourcePath, { method: "GET", query });
    },
    get(id: string): Promise<ApiResult<TItem>> {
      return apiFetch<TItem>(`${resourcePath}/${id}`, { method: "GET" });
    },
    create(input: TCreate): Promise<ApiResult<TItem>> {
      return apiFetch<TItem>(resourcePath, { method: "POST", body: input });
    },
    update(id: string, input: TUpdate): Promise<ApiResult<TItem>> {
      return apiFetch<TItem>(`${resourcePath}/${id}`, {
        method: "PUT",
        body: input,
      });
    },
    remove(id: string): Promise<ApiResult<string>> {
      return apiFetch<string>(`${resourcePath}/${id}`, { method: "DELETE" });
    },
  };
}
