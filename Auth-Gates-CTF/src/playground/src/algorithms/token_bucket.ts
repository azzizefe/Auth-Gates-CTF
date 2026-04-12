import type { AlgorithmInstance, AlgorithmConfig, AlgorithmDescription, Request, SimResult } from './types';

/**
 * Token Bucket Rate Limiter
 *
 * Tokens are added at a fixed rate. Each request consumes one token.
 * Allows short bursts up to bucket capacity but enforces average rate.
 */
export class TokenBucketLimiter implements AlgorithmInstance {
  readonly id = 'token-bucket';
  private tokens: number = 0;
  private lastRefillTime: number = 0;

  describe(): AlgorithmDescription {
    return {
      name: 'Token Bucket (Jeton Kovası)',
      shortName: 'Token Bucket',
      description:
        'Jetonlar kovaya sabit bir hızla eklenir. Her istek 1 jeton tüketir. ' +
        'Kova boşsa istek reddedilir. Kısa süreli ani trafik patlamalarına (burst) izin vererek ' +
        'esnek bir hız sınırlama sağlar.',
      pros: [
        'Burst trafiğe izin verir — kullanıcı deneyimi iyi',
        'Ortalama hızı sınırlar, piklere esneklik tanır',
        'Çoğu API gateway varsayılan algoritmadır',
      ],
      cons: [
        'Parametre ayarı gerektirir (kapasite + dolum hızı)',
        'Büyük burst sonrası uzun bekleme süresi',
        'Dağıtık ortamda token senkronizasyonu zor',
      ],
      bestFor: 'Genel amaçlı API rate limiting, CDN ve yük dengeleyiciler',
    };
  }

  simulate(requests: Request[], config: AlgorithmConfig): SimResult[] {
    this.reset();
    this.tokens = config.capacity;
    const results: SimResult[] = [];

    for (const req of requests) {
      // Refill tokens based on elapsed time
      if (this.lastRefillTime === 0) {
        this.lastRefillTime = req.timestamp;
      }

      const elapsed = (req.timestamp - this.lastRefillTime) / 1000;
      this.tokens = Math.min(config.capacity, this.tokens + elapsed * config.refillRate);
      this.lastRefillTime = req.timestamp;

      const accepted = this.tokens >= 1;

      if (accepted) {
        this.tokens -= 1;
      }

      results.push({
        requestId: req.id,
        timestamp: req.timestamp,
        accepted,
        tokensRemaining: Math.floor(this.tokens),
        reason: accepted ? undefined : `No tokens available: ${Math.floor(this.tokens)}/${config.capacity}`,
      });
    }

    return results;
  }

  reset(): void {
    this.tokens = 0;
    this.lastRefillTime = 0;
  }
}
