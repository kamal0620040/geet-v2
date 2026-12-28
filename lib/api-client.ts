import type { z } from "zod";

type ApiEnvelopeRequest<T extends { success: true; data: unknown }> = {
  url: string;
  schema: z.ZodType<T>;
  label: string;
  signal?: AbortSignal | undefined;
};

type FetchOutcome =
  | { ok: true; payload: unknown }
  | { ok: false; status: number };

const inFlight = new Map<string, Promise<FetchOutcome>>();

const fetchJson = (url: string): Promise<FetchOutcome> => {
  const existing = inFlight.get(url);
  if (existing) return existing;

  const pending = fetch(url)
    .then(async (response): Promise<FetchOutcome> => {
      if (!response.ok) return { ok: false, status: response.status };
      return { ok: true, payload: await response.json() };
    })
    .finally(() => {
      inFlight.delete(url);
    });

  inFlight.set(url, pending);
  return pending;
};

const awaitWithSignal = <T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> => {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(
      signal.reason ?? new DOMException("Request aborted", "AbortError"),
    );
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      reject(signal.reason ?? new DOMException("Request aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    void promise.then(resolve, reject).finally(() => {
      signal.removeEventListener("abort", onAbort);
    });
  });
};

export async function fetchApiEnvelope<T extends { success: true; data: unknown }>({
  url,
  schema,
  label,
  signal,
}: ApiEnvelopeRequest<T>): Promise<T["data"]> {
  const outcome = await awaitWithSignal(fetchJson(url), signal);
  if (!outcome.ok) {
    throw new Error(`Failed to fetch ${label}: ${outcome.status}`);
  }

  const parsed = schema.safeParse(outcome.payload);
  if (!parsed.success) {
    throw new Error(`Invalid ${label} response`);
  }
  return parsed.data.data;
}
