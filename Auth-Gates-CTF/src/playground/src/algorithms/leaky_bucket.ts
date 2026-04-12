import type { AlgorithmInstance, AlgorithmConfig, AlgorithmDescription, Request, SimResult } from './types';

/**
 * Leaky Bucket Rate Limiter
 *
 * Requests enter a queue (bucket). The bucket "leaks" at a fixed rate.
 * If the queue is full, new requests are rejected.
 * Forces traffic to a perfectly smooth, constant rate.
 */
export class LeakyBucketLimiter implements AlgorithmInstance {
  readonly id = 'leaky-bucket';
  private queue: number[] = [];
  private lastLeakTime: number = 0;

  describe(): AlgorithmDescription {
    return {
      name: 'Leaky Bucket (Sızdıran Kova)',
      shortName: 'Leaky Bucket',
      description:
        'İstekler bir kuyruğa girer ve kova sabit bir hızla "sızdırır" (işlenir). ' +
        'Kuyruk (kova) doluysa yeni istekler reddedilir. ' +
        'Trafiği tamamen pürüzsüz ve sabit bir çıkış hızına zorlar.',
      pros: [
        'Trafiği tamamen düzleştirir — sabit çıkış hızı',
        'Arka uç servisleri koruması mükemmel',
        'Basit kuyruk mantığı ile anlaşılması kolay',
      ],
      cons: [
        'Burst trafiğe izin vermez — kullanıcı deneyimi düşebilir',
        'Kuyruk beklemesi ek gecikme yaratır',
        'Anlık meşru trafik artışlarına uyum sağlayamaz',
      ],
      bestFor: 'Sabit çıkış hızı gerektiren işlem kuyrukları ve ödeme sistemleri',
    };
  }

  simulate(requests: Request[], config: AlgorithmConfig): SimResult[] {
    this.reset();
    const results: SimResult[] = [];

    for (const req of requests) {
      // Leak (drain) items from queue based on elapsed time
      if (this.lastLeakTime === 0) {
        this.lastLeakTime = req.timestamp;
      }

      const elapsed = (req.timestamp - this.lastLeakTime) / 1000;
      const leaked = Math.floor(elapsed * config.refillRate);
      if (leaked > 0) {
        this.queue = this.queue.slice(leaked);
        this.lastLeakTime = req.timestamp;
      }

      const accepted = this.queue.length < config.capacity;

      if (accepted) {
        this.queue.push(req.timestamp);
      }

      results.push({
        requestId: req.id,
        timestamp: req.timestamp,
        accepted,
        queueSize: this.queue.length,
        reason: accepted ? undefined : `Queue full: ${this.queue.length}/${config.capacity}`,
      });
    }

    return results;
  }

  reset(): void {
    this.queue = [];
    this.lastLeakTime = 0;
  }
}
