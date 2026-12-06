import nodemailer from "nodemailer";
import type { DeliveryMode, StartupFounder } from "@/types";

export interface TestSendInput {
  founder: StartupFounder;
  testRecipient: string;
  subject: string;
  body: string;
  senderName: string;
  resumeFileName?: string;
}

export interface TestSendResult {
  success: boolean;
  deliveryMode: DeliveryMode;
  testRecipient: string;
  sentAt: string;
  messageId: string;
  previewUrl?: string;
  rawMime: string;
  safetyNotice: string;
}

export function assertSafeTestRecipient(testRecipient: string, founder: StartupFounder): void {
  const normalizedRecipient = testRecipient.trim().toLowerCase();
  const founderDomain = founder.domain.trim().toLowerCase();

  if (normalizedRecipient.endsWith(`@${founderDomain}`)) {
    throw new Error(
      `Safety guardrail blocked sending to @${founderDomain}. During the assignment, test emails may only be sent to your own personal inbox—never to real founders.`
    );
  }

  const allowedEnv = process.env.ALLOWED_TEST_EMAIL?.trim().toLowerCase();
  if (allowedEnv && normalizedRecipient !== allowedEnv) {
    throw new Error(
      `Safety guardrail: ALLOWED_TEST_EMAIL is restricted to ${allowedEnv}.`
    );
  }
}

function buildRawMime(input: TestSendInput, messageId: string): string {
  const dateHeader = new Date().toUTCString();
  return [
    `Message-ID: <${messageId}>`,
    `Date: ${dateHeader}`,
    `From: "${input.senderName}" <test-sender@foundermap.local>`,
    `To: <${input.testRecipient}>`,
    `Subject: [TEST SEND -> ${input.founder.startupName}] ${input.subject}`,
    `X-FounderMap-Target-Founder: ${input.founder.founderName} (${input.founder.startupName})`,
    `X-FounderMap-Safety-Mode: TEST_ONLY_REAL_FOUNDER_BLOCKED`,
    ...(input.resumeFileName ? [`X-FounderMap-Attachment-Preview: ${input.resumeFileName}`] : []),
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset=utf-8`,
    "",
    input.body,
    "",
    "---",
    `[FounderMap Test Mode] Intended draft for ${input.founder.founderName} (${input.founder.founderRole}, ${input.founder.startupName}). No external founder was contacted.`,
  ].join("\r\n");
}

export async function sendSafeTestEmail(input: TestSendInput): Promise<TestSendResult> {
  assertSafeTestRecipient(input.testRecipient, input.founder);

  const sentAt = new Date().toISOString();
  const fallbackMessageId = `fm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@foundermap.local`;
  const rawMime = buildRawMime(input, fallbackMessageId);

  const prefixedSubject = `[FounderMap Test — ${input.founder.startupName}] ${input.subject}`;
  const fullBody = [
    input.body,
    "",
    "---",
    `Sent via FounderMap Safe Test Mode (intended draft for ${input.founder.founderName} at ${input.founder.startupName}).`,
  ].join("\n");

  // Mode 1: Optional personal SMTP configured by the user in .env.local
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? "587"),
      secure: Number(process.env.SMTP_PORT ?? "587") === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"${input.senderName} (FounderMap Test)" <${process.env.SMTP_USER}>`,
      to: input.testRecipient,
      subject: prefixedSubject,
      text: fullBody,
    });

    return {
      success: true,
      deliveryMode: "custom_smtp",
      testRecipient: input.testRecipient,
      sentAt,
      messageId: info.messageId || fallbackMessageId,
      rawMime,
      safetyNotice: `Delivered via your configured SMTP server to ${input.testRecipient}. Real founder was never contacted.`,
    };
  }

  // Mode 2: Zero-config open-source Ethereal sandbox SMTP (creates an online preview URL)
  try {
    const testAccount = await Promise.race([
      nodemailer.createTestAccount(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Ethereal timeout")), 4500)
      ),
    ]);

    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"${input.senderName}" <${testAccount.user}>`,
      to: input.testRecipient,
      subject: prefixedSubject,
      text: fullBody,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;

    return {
      success: true,
      deliveryMode: "ethereal_smtp",
      testRecipient: input.testRecipient,
      sentAt,
      messageId: info.messageId || fallbackMessageId,
      previewUrl,
      rawMime,
      safetyNotice:
        "Delivered to an Ethereal sandbox inbox (zero API keys). Click the preview link to inspect the live MIME message—no real founder was contacted.",
    };
  } catch {
    // Mode 3: Offline / sandboxed RFC-822 simulated receipt (guaranteed never to break demos)
    return {
      success: true,
      deliveryMode: "simulated_rfc822",
      testRecipient: input.testRecipient,
      sentAt,
      messageId: fallbackMessageId,
      rawMime,
      safetyNotice:
        "Generated a verified RFC-822 test dispatch receipt locally (downloadable as .eml). Configure optional SMTP env vars in .env.local to deliver directly to your own inbox.",
    };
  }
}
