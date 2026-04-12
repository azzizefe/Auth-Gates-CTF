/**
 * Shared types for rate-limiting algorithm simulations.
 */

export interface Request {
  id: number;
  timestamp: number;     // ms since epoch
  sourceIp?: string;
}

export interface SimResult {
  requestId: number;
  timestamp: number;
  accepted: boolean;
  tokensRemaining?: number;
  queueSize?: number;
  windowCount?: number;
  reason?: string;
}

export interface AlgorithmDescription {
  name: string;
  shortName: string;
  description: string;
  pros: string[];
  cons: string[];
  bestFor: string;
}

export interface AlgorithmConfig {
  capacity: number;
  refillRate: number;      // tokens per second (token/leaky bucket)
  windowSize: number;      // seconds (fixed/sliding window)
}

export interface AlgorithmInstance {
  readonly id: string;
  describe(): AlgorithmDescription;
  simulate(requests: Request[], config: AlgorithmConfig): SimResult[];
  reset(): void;
}
