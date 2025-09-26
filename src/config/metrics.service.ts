import { Injectable } from '@nestjs/common';
import { register, Counter, Histogram, Gauge } from 'prom-client';

@Injectable()
export class MetricsService {
  public readonly httpRequestsTotal: Counter<string>;
  public readonly httpRequestDuration: Histogram<string>;
  public readonly activeConnections: Gauge<string>;
  public readonly itemsTotal: Gauge<string>;

  constructor() {
    // CONTADOR DE REQUISIÇÕES HTTP
    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [register],
    });

    // HISTOGRAMA DE DURAÇÃO DAS REQUISIÇÕES HTTP
    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [register],
    });

    // CONTADOR DE CONEXÕES ATIVAS
    this.activeConnections = new Gauge({
      name: 'active_connections',
      help: 'Number of active connections',
      registers: [register],
    });

    // CONTADOR DE ITENS TOTAIS
    this.itemsTotal = new Gauge({
      name: 'items_total',
      help: 'Total number of items in the system',
      registers: [register],
    });
  }

  getRegistry() {
    return register;
  }

  async getMetrics(): Promise<string> {
    return await register.metrics();
  }
}