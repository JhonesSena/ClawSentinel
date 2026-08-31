import type {
  EvaluationInput,
  EvaluationResult,
  SentinelEventInput,
} from "@clawsentinel/core";

export interface ClawSentinelClientOptions {
  baseUrl: string;
  apiKey: string;
  timeoutMs?: number;
}

export class ClawSentinelClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;

  constructor(options: ClawSentinelClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.apiKey = options.apiKey;
    this.timeoutMs = options.timeoutMs ?? 2500;
  }

  async record(event: SentinelEventInput): Promise<{ id: number; eventId: string; hash: string }> {
    return this.request("/v1/events", {
      method: "POST",
      body: JSON.stringify(event),
    });
  }

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    return this.request("/v1/evaluate", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async sendOpenClawSnapshot(snapshot: Record<string, unknown>): Promise<{ ok: boolean; snapshotId: number }> {
    return this.request("/v1/snapshots/openclaw", {
      method: "POST",
      body: JSON.stringify(snapshot),
    });
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          "content-type": "application/json",
          "x-clawsentinel-key": this.apiKey,
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`ClawSentinel ${response.status}: ${body}`);
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }
}
