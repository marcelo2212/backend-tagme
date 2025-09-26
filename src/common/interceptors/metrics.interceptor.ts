import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request, Response } from 'express';
import { MetricsService } from '../../config/metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, route } = request;
    const routePath = route?.path || request.url;

    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const duration = (Date.now() - startTime) / 1000;
        const statusCode = response.statusCode.toString();

        this.metricsService.httpRequestsTotal
          .labels(method, routePath, statusCode)
          .inc();

        this.metricsService.httpRequestDuration
          .labels(method, routePath, statusCode)
          .observe(duration);
      }),
      catchError((error) => {
        const duration = (Date.now() - startTime) / 1000;
        const statusCode = error.status || 500;

        this.metricsService.httpRequestsTotal
          .labels(method, routePath, statusCode.toString())
          .inc();

        this.metricsService.httpRequestDuration
          .labels(method, routePath, statusCode.toString())
          .observe(duration);

        throw error;
      }),
    );
  }
}