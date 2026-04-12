import type { AlgorithmInstance, AlgorithmConfig, AlgorithmDescription, Request, SimResult } from './types';

/**
 * Concurrent Connection Limiter
 *
 * Limits the number of in-flight (active) requests at any given time.
 * Unlike rate-based limiters, this measures concurrency, not throughput.
 * When a request "completes" (simulated duration), the slot is freed.
 */
export class ConcurrentLimiter implements AlgorithmInstance {
  readonly id = 'concurrent-limiter';
  private activeRequests: { id: number; releaseAt: number }[] = [];

  describe(): AlgorithmDescription {
    return {
      name: 'Concurrent Limiter (Eşzamanlılık Limiti)',
      shortName: 'Concurrent',
      description:
        'Aynı anda işlenebilecek maksimum istek sayısını sınırlar. ' +
        'Bir istek tamamlanmadan yeni bir istek kabul edilmez (kapasite doluysa). ' +
        'Hız değil, eşzamanlılık kontrol edilir — yavaş istekler sistemi kilitleyebilir.',
      pros: [
        'Arka uç kaynak tükenmesini doğrudan önler',
        'Yavaş isteklerin etkisini sınırlar',
        'Veritabanı bağlantı havuzları için ideal',
      ],
      cons: [
        'Saniye başına istek hızını doğrudan kontrol edemez',
        'İstek süresi tahmin edilemezse ayarı zor',
        'İstek tamamlanma süresine bağımlı',
      ],
      bestFor: 'Veritabanı bağlantı havuzları, dosya işleme ve kaynak yoğun operasyonlar',
    };
  }

  simulate(requests: Request[], config: AlgorithmConfig): SimResult[] {
    this.reset();
    const results: SimResult[] = [];
    // Simulate each request having a processing duration
    // Duration = 1000ms / refillRate (refillRate acts as "completions per second")
    const processingDurationMs = config.refillRate > 0 ? (1000 / config.refillRate) : 1000;

    for (const req of requests) {
      // Release completed requests
      this.activeRequests = this.activeRequests.filter(
        (r) => r.releaseAt > req.timestamp
      );

      const accepted = this.activeRequests.length < config.capacity;

      if (accepted) {
        this.activeRequests.push({
          id: req.id,
          releaseAt: req.timestamp + processingDurationMs,
        });
      }

      results.push({
        requestId: req.id,
        timestamp: req.timestamp,
        accepted,
        queueSize: this.activeRequests.length,
        reason: accepted
          ? undefined
          : `Max concurrency reached: ${this.activeRequests.length}/${config.capacity}`,
      });
    }

    return results;
  }

  reset(): void {
    this.activeRequests = [];
  }
}
