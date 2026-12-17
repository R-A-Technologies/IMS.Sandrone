import nodemailer from 'nodemailer';
import AppSettings from '../models/AppSettings.js';
import { decryptSecret } from './secureSecret.js';
export async function getMailer() {
  const settings = await AppSettings.findOne({ key: 'global' }).lean();
  const smtp = settings?.smtp;
  if (!smtp?.enabled || !smtp.host || !smtp.fromEmail) throw new Error('SMTP is not configured or enabled by the administrator.');
  const transporter = nodemailer.createTransport({ host: smtp.host, port: Number(smtp.port || 587), secure: Boolean(smtp.secure), auth: smtp.username ? { user: smtp.username, pass: decryptSecret(smtp.passwordEncrypted) } : undefined });
  return { transporter, from: { name: smtp.fromName || 'Saandrone', address: smtp.fromEmail } };
}
export async function sendSystemEmail({ to, subject, text, html }) {
  const { transporter, from } = await getMailer();
  return transporter.sendMail({ from, to, subject, text, html });
}
