import nextEnv from "@next/env";
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { loadEnvConfig } = nextEnv;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnvConfig(root);
process.env.DATABASE_URL ??= "file:./dev.db";
const prisma = new PrismaClient();
const strictSamples = process.argv.includes("--strict-samples");
const strictSources = process.argv.includes("--strict-sources");
const issues = [];
const grouped = [];

function sampleRows(label, rows, title = (row) => row.title ?? row.slug ?? row.name ?? row.id) {
  const samples = rows.filter((row) => row.sample === true);
  grouped.push({ label, count: samples.length, items: samples.map(title) });
}

try {
  const [events, initiatives, partners, colleges, testimonials, team, announcements, reach, faqs, gallery, pages] = await Promise.all([
    prisma.event.findMany(), prisma.initiative.findMany(), prisma.partner.findMany(), prisma.college.findMany(),
    prisma.testimonial.findMany(), prisma.teamMember.findMany(), prisma.announcement.findMany(),
    prisma.reachLocation.findMany(), prisma.faqEntry.findMany(), prisma.galleryItem.findMany(), prisma.pageContent.findMany(),
  ]);
  sampleRows("Events", events);
  sampleRows("Initiatives", initiatives);
  sampleRows("Partners", partners);
  sampleRows("Colleges", colleges);
  sampleRows("Testimonials", testimonials);
  sampleRows("Team members", team);
  sampleRows("Announcements", announcements);
  sampleRows("Reach locations", reach);
  sampleRows("FAQs", faqs, (row) => row.question);
  sampleRows("Gallery items", gallery, (row) => `${row.title} (${row.src})`);
  sampleRows("Pages", pages);

  const toolContent = JSON.parse(readFileSync(path.join(root, "data/sample-tool-content.json"), "utf8"));
  grouped.push({ label: "Speaker Booth prompts", count: toolContent.practiceTopics.filter((row) => row.sample).length, items: toolContent.practiceTopics.filter((row) => row.sample).map((row) => row.text) });
  grouped.push({ label: "Pathfinder recommendation mapping", count: toolContent.pathfinderMatches.sample ? 1 : 0, items: toolContent.pathfinderMatches.sample ? [toolContent.pathfinderMatches.notice] : [] });
  grouped.push({ label: "Milestone examples", count: toolContent.milestoneOptions.filter((row) => row.sample).length, items: toolContent.milestoneOptions.filter((row) => row.sample).map((row) => row.label) });
  grouped.push({ label: "Pathfinder question sets", count: toolContent.pathfinderQuestions.filter((row) => row.sample).length, items: toolContent.pathfinderQuestions.filter((row) => row.sample).map((row) => row.question) });

  const missingSource = events.filter((event) => !event.sample && event.status === "LISTED" && !event.source?.trim());
  const datedPast = events.filter((event) => !event.sample && event.status === "LISTED" && event.startsAt && event.startsAt.getTime() < Date.now());
  if (missingSource.length) issues.push(`Listed non-sample events without a source URL: ${missingSource.map((item) => item.title).join(", ")}`);
  if (datedPast.length) issues.push(`Listed non-sample events with a past start date: ${datedPast.map((item) => item.title).join(", ")}`);

  let sampleCount = 0;
  for (const group of grouped) {
    sampleCount += group.count;
    console.log(`\n${group.label}: ${group.count} sample item(s)`);
    for (const item of group.items) console.log(`  - ${item}`);
  }
  console.log(`\nContent audit: ${sampleCount} sample item(s) identified.`);
  if (issues.length) {
    for (const issue of issues) console.warn(`REVIEW: ${issue}`);
    if (strictSources) process.exitCode = 1;
  }
  if (strictSamples && sampleCount) {
    console.error("ERROR: strict sample mode requires replacing/removing every item listed above.");
    process.exitCode = 1;
  }
} catch (error) {
  console.error("Content audit could not complete.", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
