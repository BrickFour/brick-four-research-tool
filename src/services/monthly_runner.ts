import cron from "node-cron";
import { getActiveJobs, markJobSentThisMonth } from "./scheduler_service";
import { generateReportWithGemini } from "./llm_service";
import { buildMarketResearchPdfBuffer, buildCompetitorResearchPdfBuffer } from "./export_service";
import { sendReportEmail } from "./email_service";

export async function runDueMonthlyJobs() {
  console.log(`[Monthly Runner] Checking for due monthly research refreshes...`);
  const jobs = getActiveJobs();
  const todayMonthKey = new Date().toISOString().slice(0, 7); // "YYYY-MM"

  for (const job of jobs) {
    const lastSentMonthKey = job.lastSentAt ? job.lastSentAt.slice(0, 7) : null;
    if (lastSentMonthKey === todayMonthKey) {
      console.log(`[Monthly Runner] Job ${job.id} for ${job.targetArea} already sent this month (${todayMonthKey}). Skipping.`);
      continue;
    }

    console.log(`[Monthly Runner] Executing automatic monthly refresh for job: ${job.id} (${job.reportType} at ${job.targetArea})`);

    try {
      const report = await generateReportWithGemini({
        report_type: job.reportType,
        property_type: job.propertyType || "residential",
        target_area: job.targetArea,
        website_url: job.websiteUrl,
        business_name: job.businessName,
        business_type: job.businessType,
        current_date: new Date().toISOString().split("T")[0],
      });

      const pdfBuffer = job.reportType === "competitor_research"
        ? await buildCompetitorResearchPdfBuffer(report)
        : await buildMarketResearchPdfBuffer(report);

      console.log(`[Monthly Runner] Mail send functionality disabled. Skipping email delivery for job ${job.id}.`);

      markJobSentThisMonth(job.id);
      console.log(`[Monthly Runner] Successfully completed monthly run for job ${job.id}.`);
    } catch (err) {
      console.error(`[Monthly Runner Error] Monthly job execution failed for job ${job.id}:`, err);
    }
  }
}

export function initMonthlyScheduler() {
  // Runs at 09:00 on the 1st of every month (server local time)
  cron.schedule("0 9 1 * *", () => {
    console.log("[Scheduler] 1st of the month reached! Triggering due monthly jobs.");
    runDueMonthlyJobs().catch(err => console.error("[Scheduler Monthly Run Error]:", err));
  });

  console.log("[Scheduler] Recurring monthly job scheduler initialized. Schedule is set for 09:00 on the 1st day of every month.");

  // Safety catch-up: also check once on server startup, in case the server was offline exactly on the 1st (e.g. Cloud Run cold start) and a job is overdue.
  console.log("[Scheduler] Running safety startup catch-up check...");
  runDueMonthlyJobs().catch((err) => console.error("[Scheduler Startup Catch-up Failed]:", err));
}
