import fs from "fs";
import path from "path";

export interface ScheduledReportJob {
  id: string;                 // uuid
  reportType: "market_research" | "competitor_research";
  propertyType?: "residential" | "industrial" | "commercial";
  targetArea: string;
  websiteUrl: string;
  businessName: string;
  businessType: string;
  createdAt: string;          // ISO date
  monthsRemaining: number;    // starts at 3, decrements after each monthly send
  lastSentAt: string | null;  // ISO date of last monthly send
}

const DATA_DIR = path.join(process.cwd(), "data");
const JOBS_FILE = path.join(DATA_DIR, "scheduled_jobs.json");

function ensureDirectoryAndFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(JOBS_FILE)) {
    fs.writeFileSync(JOBS_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

export function loadJobs(): ScheduledReportJob[] {
  try {
    ensureDirectoryAndFile();
    const data = fs.readFileSync(JOBS_FILE, "utf-8");
    return JSON.parse(data) as ScheduledReportJob[];
  } catch (error) {
    console.error("[Scheduler Service] Error loading jobs:", error);
    return [];
  }
}

export function saveJobs(jobs: ScheduledReportJob[]) {
  try {
    ensureDirectoryAndFile();
    fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2), "utf-8");
  } catch (error) {
    console.error("[Scheduler Service] Error saving jobs:", error);
  }
}

export function addJob(job: ScheduledReportJob) {
  const jobs = loadJobs();
  const existingIndex = jobs.findIndex(
    j => j.targetArea.toLowerCase() === job.targetArea.toLowerCase() &&
         j.reportType === job.reportType &&
         (j.propertyType || "residential") === (job.propertyType || "residential")
  );
  if (existingIndex !== -1) {
    console.log(`[Scheduler Service] Existing job found for ${job.targetArea} (${job.reportType} - ${job.propertyType || "residential"}). Overwriting with fresh 3-month cycle.`);
    jobs[existingIndex] = job;
  } else {
    console.log(`[Scheduler Service] Adding new monthly schedule for ${job.targetArea} (${job.reportType} - ${job.propertyType || "residential"}).`);
    jobs.push(job);
  }
  saveJobs(jobs);
}

export function getActiveJobs(): ScheduledReportJob[] {
  return loadJobs().filter(j => j.monthsRemaining > 0);
}

export function markJobSentThisMonth(id: string) {
  const jobs = loadJobs();
  const jobIndex = jobs.findIndex(j => j.id === id);
  if (jobIndex === -1) return;

  const job = jobs[jobIndex];
  job.monthsRemaining -= 1;
  job.lastSentAt = new Date().toISOString();

  if (job.monthsRemaining <= 0) {
    console.log(`[Scheduler Service] Job ${id} for ${job.targetArea} has completed all monthly cycles. Removing job.`);
    jobs.splice(jobIndex, 1);
  } else {
    console.log(`[Scheduler Service] Job ${id} for ${job.targetArea} updated: ${job.monthsRemaining} cycles remaining.`);
    jobs[jobIndex] = job;
  }
  saveJobs(jobs);
}
