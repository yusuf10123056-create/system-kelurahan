import type { Paging } from "./page-model";

export type ResponseMeta = Paging | Record<string, unknown> | null;

export type WebResponse<
  T = unknown,
  M extends ResponseMeta = ResponseMeta,
> = {
  success: boolean;
  message: string;
  data: T | null;
  meta: M | null;
};
