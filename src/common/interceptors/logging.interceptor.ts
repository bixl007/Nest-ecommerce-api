import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  /**
   * Intercepts incoming requests to record starts, execute handlers, and log latencies on completion.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip } = request;
    const userEmail = request.user?.email || 'anonymous';

    const now = Date.now();
    this.logger.log(`Incoming request - Method: ${method} | Path: ${url} | IP: ${ip} | User: ${userEmail}`);

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const statusCode = response.statusCode;
        const delay = Date.now() - now;

        this.logger.log(
          `Request completed - Method: ${method} | Path: ${url} | Status: ${statusCode} | Duration: ${delay}ms`,
        );
      }),
    );
  }
}
