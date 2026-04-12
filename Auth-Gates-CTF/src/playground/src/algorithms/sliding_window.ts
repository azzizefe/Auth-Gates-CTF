import type { AlgorithmInstance, AlgorithmConfig, AlgorithmDescription, Request, SimResult } from './types';

/**
 * Sliding Window Rate Limiter
 *
 * Tracks exact timestamps of every request within a rolling window.
 * More accurate than Fixed Window — prevents boundary burst exploits.
 */
export class SlidingWindowLimiter implements AlgorithmInstance {
  readonly id = 'sliding-window';
  private requestTimestamps: number[] = [];

  describe(): AlgorithmDescription {
    return {
      name: 'Sliding Window (Kayan Pencere)',
      shortName: 'Sliding Window',
      description:
        'Her isteğin zaman damgasını kaydeder ve son N saniye içindeki toplam istek sayısını kontrol eder. ' +
        'Sabit pencereye göre çok daha hassas ve adil bir sınırlama sağlar, ancak bellek kullanımı daha yüksektir.',
      pros: [
        'Pencere sınırı sorununu tamamen çözer',
        'En doğru hız sınırlama',
        'Ani trafik patlamalarını düzgün işler',
      ],
      cons: [
        'Her isteğin zaman damgası saklanır — bellek maliyeti',
        'Yüksek trafikte zaman damgası listesi büyür',
        'Kümelendirme (distributed) ortamda senkronizasyon zor',
      ],
      bestFor: 'Hassas hız sınırlama gerektiren API gateway ve ödeme sistemleri',
    };
  }

  simulate(requests: Request[], config: AlgorithmConfig): SimResult[] {
    this.reset();
    const results: SimResult[] = [];
    const windowMs = config.windowSize * 1000;

    for (const req of requests) {
      // Evict expired timestamps
      this.requestTimestamps = this.requestTimestamps.filter(
        (t) => t > req.timestamp - windowMs
      );

      const accepted = this.requestTimestamps.length < config.capacity;

      if (accepted) {
        this.requestTimestamps.push(req.timestamp);
      }

      results.push({
        requestId: req.id,
        timestamp: req.timestamp,
        accepted,
        windowCount: this.requestTimestamps.length,
        reason: accepted ? undefined : `Sliding window full: ${this.requestTimestamps.length}/${config.capacity}`,
      });
    }

    return results;
  }

  reset(): void {
    this.requestTimestamps = [];
  }
}
