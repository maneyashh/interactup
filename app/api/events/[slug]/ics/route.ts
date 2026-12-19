import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
const escape=(s:string)=>s.replace(/\\/g,"\\\\").replace(/,/g,"\\,").replace(/;/g,"\\;").replace(/\n/g,"\\n");
export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const event=await prisma.event.findUnique({where:{slug}});
 if(!event||event.status!=="LISTED"||!event.startsAt)return new NextResponse("No confirmed date is available for this event.",{status:404});
 const fmt=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
 const body=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//InteractUp//Event//EN","BEGIN:VEVENT",`UID:${event.slug}@interactup.in`,`DTSTAMP:${fmt(new Date())}`,`DTSTART:${fmt(event.startsAt)}`,...(event.endsAt?[`DTEND:${fmt(event.endsAt)}`]:[]),`SUMMARY:${escape(event.title)}`,`DESCRIPTION:${escape(event.excerpt)}`,`LOCATION:${escape([event.venue,event.city].filter(Boolean).join(", "))}`,"END:VEVENT","END:VCALENDAR"].join("\r\n");
 return new NextResponse(body,{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":`attachment; filename="${event.slug}.ics"`}});
}
