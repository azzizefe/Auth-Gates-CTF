import type { AlgorithmInstance, AlgorithmConfig, AlgorithmDescription, Request, SimResult } from './types';

/**
 * Fixed Window Rate Limiter
 *
 * Divides time into discrete fixed-size windows and maintains a counter per window.
 * Simple and memory-efficient but vulnerable to boundary burst attacks.
 */
export class FixedWindowLimiter implements AlgorithmInstance {
  readonly id = 'fixed-window';
  private windowStart: number = 0;
  private counter: number = 0;

  describe(): AlgorithmDescription {
    return {
      name: 'Fixed Window (Sabit Pencere)',
      shortName: 'Fixed Window',
      description:
        'Zamanı sabit dilimlerle (örn. 1 dakika) bölümlere ayırır ve her dilim için bir sayaç tutar. ' +
        'Sayaç kapasiteyi aşarsa pencere sıfırlanana kadar yeni istekler reddedilir. ' +
        'Pencere geçiş anlarında 2x limit kullanılabilir (boundary burst).',
      pros: [
        'Çok basit ve bellek dostu (tek sayaç)',
        'Düşük hesaplama maliyeti',
        'Dağıtık sistemlerde uygulaması kolay',
      ],
      cons: [
        'Pencere sınırında 2x burst mümkün',
        'Adil olmayan dağılım — erken gelenler avantajlı',
        'Pencere sonunda ani sıfırlama problemi',
      ],
      bestFor: 'Basit API limitlemesi, loglama ve metrik tabanlı kontroller',
    };
  }

  simulate(requests: Request[], config: AlgorithmConfig): SimResult[] {
    this.reset();
    const windowMs = config.windowSize * 1000;
    const results: SimResult[] = [];

    for (const req of requests) {
      // Check if we need to open a new window
      if (this.windowStart === 0) {
        this.windowStart = req.timestamp;
      }

      if (req.timestamp - this.windowStart >= windowMs) {
        // New window
        this.windowStart = req.timestamp;
        this.counter = 0;
      }

      const accepted = this.counter < config.capacity;

      if (accepted) {
        this.counter++;
      }

      results.push({
        requestId: req.id,
        timestamp: req.timestamp,
        accepted,
        windowCount: this.counter,
        reason: accepted ? undefined : `Window limit reached: ${this.counter}/${config.capacity}`,
      });
    }

    return results;
  }

  reset(): void {
    this.windowStart = 0;
    this.counter = 0;
  }
}
