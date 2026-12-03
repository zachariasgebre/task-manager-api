import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASS');

    this.transporter = host && user && pass
      ? nodemailer.createTransport({
          host,
          port: Number(config.get('SMTP_PORT') ?? 587),
          secure: false,
          auth: { user, pass },
        })
      : null;
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  async sendWelcomeEmail(to: string, name: string) {
    if (!this.transporter) {
      this.logger.warn('SMTP is not configured; welcome email was not sent');
      return;
    }

    const safeName = this.escapeHtml(name);
    return this.transporter.sendMail({
      from: 'Task Manager <no-reply@example.com>',
      to,
      subject: 'Welcome to Task Manager',
      text: `Hello ${name}, your account is ready.`,
      html: `<h2>Welcome, ${safeName}!</h2><p>Your account is ready.</p>`,
    });
  }
}
