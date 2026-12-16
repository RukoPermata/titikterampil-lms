import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { buildOtpEmailTemplate } from './templates/otp-email.template';

export interface SendOtpEmailParams {
  to: string;
  fullname: string;
  code: string;
  expiresMinutes?: number;
}

export interface SendOtpEmailResult {
  delivery: 'smtp' | 'dev_console';
}

/**
 * Layanan pengiriman email 2FA menggunakan Nodemailer + SMTP (default Gmail SMTP).
 * Jika kredensial SMTP belum diisi pada mode development lokal, kode dicatat sementara
 * di console dev agar pengujian tidak terhenti; pada produksi selalu mewajibkan SMTP.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendOtpEmail(params: SendOtpEmailParams): Promise<SendOtpEmailResult> {
    const host =
      this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const port = Number(this.configService.get<string>('SMTP_PORT') || 465);
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const pass = this.configService
      .get<string>('SMTP_PASS')
      ?.replace(/\s+/g, '');
    const from =
      this.configService.get<string>('SMTP_FROM') ||
      (user ? `"Titik Terampil" <${user}>` : 'titikterampil.auth@gmail.com');

    const template = buildOtpEmailTemplate({
      fullname: params.fullname,
      code: params.code,
      expiresMinutes: params.expiresMinutes ?? 5,
    });

    if (!user || !pass) {
      if (process.env.NODE_ENV === 'production') {
        throw new InternalServerErrorException(
          'Layanan pengiriman email 2FA belum dikonfigurasi di server.',
        );
      }

      this.logger.warn(
        `[DEV MODE] SMTP_PASS belum diisi. Kode OTP untuk ${params.to}: ${params.code} (berlaku ${params.expiresMinutes ?? 5} menit)`,
      );
      return { delivery: 'dev_console' };
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    try {
      await transporter.sendMail({
        from,
        to: params.to,
        subject: template.subject,
        text: template.text,
        html: template.html,
      });
      return { delivery: 'smtp' };
    } catch (error) {
      this.logger.error(
        `Gagal mengirim email OTP 2FA ke ${params.to}: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      throw new InternalServerErrorException(
        'Gagal mengirim kode verifikasi ke email. Periksa konfigurasi SMTP atau coba beberapa saat lagi.',
      );
    }
  }
}
