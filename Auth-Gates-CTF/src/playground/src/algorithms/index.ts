export type { Request, SimResult, AlgorithmDescription, AlgorithmConfig, AlgorithmInstance } from './types';
export { TokenBucketLimiter } from './token_bucket';
export { LeakyBucketLimiter } from './leaky_bucket';
export { FixedWindowLimiter } from './fixed_window';
export { SlidingWindowLimiter } from './sliding_window';
export { ConcurrentLimiter } from './concurrent_limiter';

import { TokenBucketLimiter } from './token_bucket';
import { LeakyBucketLimiter } from './leaky_bucket';
import { FixedWindowLimiter } from './fixed_window';
import { SlidingWindowLimiter } from './sliding_window';
import { ConcurrentLimiter } from './concurrent_limiter';
import type { AlgorithmInstance } from './types';

/** Registry of all available algorithms */
export const ALL_ALGORITHMS: AlgorithmInstance[] = [
  new TokenBucketLimiter(),
  new LeakyBucketLimiter(),
  new FixedWindowLimiter(),
  new SlidingWindowLimiter(),
  new ConcurrentLimiter(),
];

/** Get algorithm by ID */
export function getAlgorithm(id: string): AlgorithmInstance | undefined {
  return ALL_ALGORITHMS.find((a) => a.id === id);
}
