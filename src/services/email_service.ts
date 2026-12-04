import { Resend } from "resend";

let resendInstance: Resend | null = null;

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is required. Please configure it in AI Studio Secrets or environment variables.");
  }
  if (!resendInstance) {
    resendInstance = new Resend(apiKey);
  }
  return resendInstance;
}

export async function sendReportEmail(opts: {
  to?: string;
  subject: string;
  bodyText: string;
  pdfBuffer: Buffer;
  filename: string;
}) {
  console.log(`[Email Service] Mail send functionality disabled. Skipping email delivery for: ${opts.subject}`);
  return { id: "email-disabled" };
}
