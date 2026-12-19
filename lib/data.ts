import { prisma } from "@/lib/prisma";

export async function getEvents() {
  try { return await prisma.event.findMany({ where: { status: "LISTED" }, orderBy: [{ featured: "desc" }, { startsAt: "asc" }, { title: "asc" }] }); }
  catch { return []; }
}
export async function getPage(slug: string) {
  try { return await prisma.pageContent.findUnique({ where: { slug } }); } catch { return null; }
}
export async function getInitiatives() {
  try { return await prisma.initiative.findMany({ orderBy: [{ featured: "desc" }, { sortOrder: "asc" }] }); } catch { return []; }
}
export async function getTeam() {
  try { return await prisma.teamMember.findMany({ orderBy: { sortOrder: "asc" } }); } catch { return []; }
}
export async function getAnnouncements() {
  try { return await prisma.announcement.findMany({ orderBy: [{ featured: "desc" }, { publishedAt: "desc" }] }); } catch { return []; }
}
export async function getReach() {
  try { return await prisma.reachLocation.findMany({ orderBy: { sortOrder: "asc" } }); } catch { return []; }
}
export async function getPartners() {
  try { return await prisma.partner.findMany({ orderBy: { name: "asc" } }); } catch { return []; }
}
export async function getColleges() {
  try { return await prisma.college.findMany({ orderBy: [{ city: "asc" }, { name: "asc" }] }); } catch { return []; }
}
export async function getFaq() {
  try { return await prisma.faqEntry.findMany({ orderBy: { sortOrder: "asc" } }); } catch { return []; }
}
export async function getGallery() {
  try { return await prisma.galleryItem.findMany({ orderBy: { sortOrder: "asc" } }); } catch { return []; }
}
export async function getTestimonials() {
  try { return await prisma.testimonial.findMany({ where: { featured: true }, orderBy: { sortOrder: "asc" } }); } catch { return []; }
}
export async function getSettings() {
  try { return Object.fromEntries((await prisma.siteSetting.findMany()).map((s) => [s.key, s.value])); } catch { return {}; }
}
