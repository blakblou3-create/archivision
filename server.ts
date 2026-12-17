import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer from 'nodemailer';
import path from 'path';

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_RECIPIENT_EMAIL = 'blakblou3@gmail.com';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+()\s\-.]{6,30}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_PROJECT_TYPES = new Set([
  'Villa privée',
  'Immeuble / Commercial',
  'Rénovation / Sur-mesure',
]);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 5;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 500) {
    for (const [key, entry] of rateLimitMap.entries()) {
      if (entry.resetAt <= now) {
        rateLimitMap.delete(key);
      }
    }
  }

  const current = rateLimitMap.get(ip);
  if (!current || current.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  if (current.count >= RATE_MAX_REQUESTS) {
    return true;
  }

  current.count += 1;
  return false;
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAllowedCorsOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  const normalized = origin.trim();
  if (
    normalized === 'capacitor://localhost' ||
    normalized === 'http://localhost' ||
    normalized === 'https://localhost' ||
    normalized === 'http://localhost:3000'
  ) {
    return normalized;
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && normalized === appUrl.replace(/\/+$/, '')) {
    return normalized;
  }
  return null;
}

interface AppointmentPayload {
  appointmentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  projectType: string;
  notes: string;
}

function parseAppointmentPayload(body: unknown): AppointmentPayload | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }

  const raw = body as Record<string, unknown>;
  const appointmentId =
    typeof raw.appointmentId === 'string' && ID_REGEX.test(raw.appointmentId.trim())
      ? raw.appointmentId.trim()
      : 'N/A';

  if (
    typeof raw.firstName !== 'string' ||
    typeof raw.lastName !== 'string' ||
    typeof raw.email !== 'string' ||
    typeof raw.phone !== 'string' ||
    typeof raw.projectType !== 'string'
  ) {
    return null;
  }

  const firstName = stripHeaderBreaks(raw.firstName).slice(0, 80);
  const lastName = stripHeaderBreaks(raw.lastName).slice(0, 80);
  const email = stripHeaderBreaks(raw.email).slice(0, 254);
  const phone = stripHeaderBreaks(raw.phone).slice(0, 30);
  const projectType = stripHeaderBreaks(raw.projectType);
  const notes =
    typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 1000) : '';

  if (
    firstName.length < 1 ||
    lastName.length < 1 ||
    email.length < 3 ||
    !EMAIL_REGEX.test(email) ||
    !PHONE_REGEX.test(phone) ||
    !ALLOWED_PROJECT_TYPES.has(projectType)
  ) {
    return null;
  }

  return {
    appointmentId,
    firstName,
    lastName,
    email,
    phone,
    projectType,
    notes,
  };
}

function buildEmailContent(data: AppointmentPayload) {
  const subject = `Nouveau rendez-vous EL AFAK CONSTRUCTION — ${data.lastName} ${data.firstName}`;

  const textLines = [
    'Nouvelle demande de rendez-vous — EL AFAK CONSTRUCTION',
    'Bureau d’études d’architecture et d’urbanisme',
    '',
    `Nom : ${data.lastName}`,
    `Prénom : ${data.firstName}`,
    `Adresse e-mail : ${data.email}`,
    `Téléphone : ${data.phone}`,
    `Type de projet : ${data.projectType}`,
    `Référence : ${data.appointmentId}`,
    ...(data.notes ? ['', 'Message / Disponibilités :', data.notes] : []),
  ];

  const html = `
    <div style="font-family: 'Geist', Arial, sans-serif; color: #171717; background-color: #ffffff; padding: 28px; max-width: 600px; border: 1px solid #e5e5e5; border-radius: 14px;">
      <p style="margin: 0 0 8px 0; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #737373;">
        EL AFAK CONSTRUCTION — NOUVEAU RENDEZ-VOUS
      </p>
      <h1 style="margin: 0 0 20px 0; font-size: 22px; font-weight: 600; color: #171717;">
        Demande de consultation client
      </h1>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373; width: 165px;">Nom</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-weight: 600;">${escapeHtml(data.lastName)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373;">Prénom</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-weight: 600;">${escapeHtml(data.firstName)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373;">Adresse e-mail</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-weight: 600;">${escapeHtml(data.email)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373;">Téléphone</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-weight: 600;">${escapeHtml(data.phone)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373;">Type de projet</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-weight: 600;">${escapeHtml(data.projectType)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; color: #737373;">Référence</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-family: monospace; font-size: 12px;">${escapeHtml(data.appointmentId)}</td>
        </tr>
      </table>
      ${
        data.notes
          ? `<div style="margin-top: 20px; padding: 14px; background-color: #fafafa; border: 1px solid #e5e5e5; border-radius: 10px;">
              <p style="margin: 0 0 6px 0; font-size: 12px; color: #737373; text-transform: uppercase; letter-spacing: 0.08em;">Message / Disponibilités</p>
              <p style="margin: 0; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(data.notes)}</p>
            </div>`
          : ''
      }
    </div>
  `;

  return { subject, text: textLines.join('\n'), html };
}

async function sendNotificationEmail(data: AppointmentPayload): Promise<{
  delivered: boolean;
  reason?: string;
}> {
  const recipientEmail =
    stripHeaderBreaks(process.env.APPOINTMENT_RECIPIENT_EMAIL || '') ||
    DEFAULT_RECIPIENT_EMAIL;
  const { subject, text, html } = buildEmailContent(data);

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost =
    process.env.SMTP_HOST?.trim() ||
    (smtpUser?.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT) || 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `EL AFAK CONSTRUCTION <${smtpUser}>`,
      to: recipientEmail,
      replyTo: `${data.firstName} ${data.lastName} <${data.email}>`,
      subject,
      text,
      html,
    });

    return { delivered: true };
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      'EL AFAK CONSTRUCTION <onboarding@resend.dev>';

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        reply_to: data.email,
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      throw new Error(`Resend HTTP ${res.status}`);
    }

    return { delivered: true };
  }

  return { delivered: false, reason: 'email_not_configured' };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);

  app.use('/api', (req, res, next) => {
    const allowedOrigin = getAllowedCorsOrigin(req.headers.origin);
    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  app.post('/api/appointments/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Trop de demandes envoyées. Veuillez réessayer dans une minute.',
      });
      return;
    }

    const parsed = parseAppointmentPayload(req.body);
    if (!parsed) {
      res.status(400).json({
        ok: false,
        error: 'Informations de rendez-vous invalides ou incomplètes.',
      });
      return;
    }

    try {
      const result = await sendNotificationEmail(parsed);
      res.json({
        ok: true,
        delivered: result.delivered,
        reason: result.reason,
      });
    } catch (error) {
      console.error('Appointment email notification error:', error);
      res.status(502).json({
        ok: false,
        delivered: false,
        error: "L'envoi de l'e-mail a échoué côté serveur.",
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
