import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const publicPaths = [
  "", "/about", "/events", "/programs", "/community", "/for/students",
  "/for/professionals", "/for/startups", "/for/colleges", "/for/companies",
  "/for/community", "/stories", "/team", "/faq", "/contact", "/privacy",
  "/terms", "/accessibility", "/quiz", "/booth", "/gallery", "/streak",
  "/matchmaker", "/announcements", "/startup", "/nutrients",
  "/impact", "/committee", "/committee-benefits", "/immersion",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://interactup.in").replace(/\/+$/, "");
  let eventPaths: string[] = [];
  try {
    eventPaths = (await prisma.event.findMany({ where: { status: "LISTED" }, select: { slug: true } }))
      .map((event) => `/events/${event.slug}`);
  } catch {
    // Keep static public routes available if the database is temporarily unavailable.
  }
  const paths = new Set([...publicPaths, ...eventPaths]);
  return [...paths].map((path) => ({ url: `${base}${path || "/"}` }));
}
