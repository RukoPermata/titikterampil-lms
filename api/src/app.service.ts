import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  /** Mengembalikan status dasar layanan API untuk healthcheck. */
  getHealth() {
    return {
      status: 'ok',
      service: 'titikterampil-api',
      timestamp: new Date().toISOString(),
    };
  }
}
