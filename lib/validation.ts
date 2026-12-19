import { z } from "zod";

export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Add your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254).transform((s) => s.toLowerCase()),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  website: z.string().trim().max(500).optional(),
});
export const submissionSchema = z.object({
  type: z.enum(["contact", "college", "company", "community", "newsletter"]),
  name: z.string().trim().min(2, "Add your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254).transform((s) => s.toLowerCase()),
  organization: z.string().trim().max(160).optional().or(z.literal("")),
  message: z.string().trim().max(3000).optional().or(z.literal("")),
  website: z.string().trim().max(500).optional(),
});
const validDateTime = z.string().refine((value) => value === "" || Number.isFinite(Date.parse(value)), "Enter a valid date and time.");
const safeWebUrl = z.string().trim().max(1000).refine((value) => {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}, "Enter a safe http(s) URL or a site-relative path.");
export const eventAdminSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(200), category: z.string().trim().min(2).max(80),
  city: z.string().trim().max(100).optional().nullable(), venue: z.string().trim().max(200).optional().nullable(),
  startsAt: validDateTime.optional().nullable(), endsAt: validDateTime.optional().nullable(),
  format: z.string().trim().max(50).default("Online"), excerpt: z.string().trim().min(2).max(500),
  description: z.string().trim().min(2).max(5000), agenda: z.string().max(10000).optional().nullable(),
  image: safeWebUrl.optional().nullable().or(z.literal("")), registrationLink: z.string().url().max(1000).refine((value) => value.startsWith("https://") || value.startsWith("http://"), "Use an http(s) organizer URL.").optional().nullable().or(z.literal("")),
  status: z.enum(["LISTED", "DRAFT", "CLOSED"]).default("LISTED"), featured: z.boolean().default(false), sample: z.boolean().default(false), source: safeWebUrl.max(1000).optional().nullable().or(z.literal("")),
});
const text=(max:number,required=true)=>required?z.string().trim().max(max):z.string().trim().max(max).optional().nullable();
const optionalNumber=z.preprocess(v=>v===""||v===undefined?null:v,z.number().finite().nullable());
const bool=z.boolean().default(false);
export const adminSchemas={
  partners:z.object({name:z.string().trim().min(1).max(160),kind:z.string().trim().min(1).max(80),description:text(3000,false),logo:safeWebUrl.max(500).optional().nullable(),website:safeWebUrl.optional().nullable(),city:text(120,false),sample:bool}),
  colleges:z.object({name:z.string().trim().min(1).max(200),city:z.string().trim().min(1).max(120),region:text(120,false),latitude:optionalNumber,longitude:optionalNumber,chapter:bool,sample:bool}),
  testimonials:z.object({quote:z.string().trim().min(2).max(3000),person:z.string().trim().min(1).max(160),role:z.string().trim().min(1).max(200),image:text(500,false),featured:bool,sample:bool,sortOrder:z.number().int().default(0)}),
  team:z.object({name:z.string().trim().min(1).max(160),role:z.string().trim().min(1).max(160),tenure:text(120,false),bio:text(3000,false),image:text(500,false),email:text(254,false),sortOrder:z.number().int().default(0),sample:bool}),
  initiatives:z.object({slug:z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),title:z.string().trim().min(1).max(200),category:z.string().trim().min(1).max(80),summary:z.string().trim().min(1).max(500),description:z.string().trim().min(1).max(5000),audience:z.string().trim().min(1).max(80),href:safeWebUrl.optional().nullable(),image:safeWebUrl.optional().nullable(),featured:bool,sample:bool,sortOrder:z.number().int().default(0)}),
  announcements:z.object({slug:z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),title:z.string().trim().min(1).max(200),body:z.string().trim().min(1).max(3000),publishedAt:validDateTime.nullable().optional(),href:safeWebUrl.optional().nullable(),featured:bool,sample:bool}),
  reach:z.object({name:z.string().trim().min(1).max(200),kind:z.string().trim().min(1).max(80),city:text(120,false),region:text(120,false),latitude:optionalNumber,longitude:optionalNumber,detail:text(1000,false),sortOrder:z.number().int().default(0),sample:bool}),
  faqs:z.object({question:z.string().trim().min(2).max(500),answer:z.string().trim().min(2).max(3000),sortOrder:z.number().int().default(0),sample:bool}),
  gallery:z.object({title:z.string().trim().min(1).max(200),description:z.string().trim().max(2000),category:z.string().trim().min(1).max(80),tag:z.string().trim().max(80),mediaType:z.enum(["image","video"]),src:safeWebUrl,sample:bool,sortOrder:z.number().int().default(0)}),
  pages:z.object({slug:z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),title:z.string().trim().min(1).max(200),eyebrow:text(120,false),description:text(1000,false),body:z.string().trim().min(1).max(12000),sample:bool}),
  settings:z.object({key:z.string().trim().min(1).max(160),value:z.string().max(3000)}),
};
