import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registrationSchema } from "@/lib/validation";
import { rateLimit, requestKey, sendSubmissionNotice } from "@/lib/security";

export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}){
 const key=await requestKey();if(!await rateLimit(`register:${key}`))return NextResponse.json({error:"Too many attempts. Please wait a minute and try again."},{status:429});
 let raw:unknown;try{raw=await request.json()}catch{return NextResponse.json({error:"We couldn’t read that registration."},{status:400})}
 const parsed=registrationSchema.safeParse(raw);if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message??"Check your details and try again."},{status:400});if(parsed.data.website)return NextResponse.json({ok:true});
 const {slug}=await params;
 try{
  const event=await prisma.event.findUnique({where:{slug}});if(!event||event.status!=="LISTED")return NextResponse.json({error:"This listing is no longer available."},{status:404});
  const data={...parsed.data};delete data.website;
  const record=await prisma.registration.create({data:{eventId:event.id,...data}});
  await sendSubmissionNotice(`Event registration: ${event.title}`,{event:event.title,name:record.name,email:record.email,createdAt:record.createdAt});
  return NextResponse.json({ok:true,registrationId:record.id,eventSlug:slug},{status:201});
 }catch(error){if(error&&typeof error==="object"&&"code"in error&&error.code==="P2002")return NextResponse.json({error:"You’re already registered with that email for this event."},{status:409});console.error("Registration failed",error);return NextResponse.json({error:"We couldn’t complete that registration. Please try again."},{status:500})}
}
