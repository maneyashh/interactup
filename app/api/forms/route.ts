import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { submissionSchema } from "@/lib/validation";
import { rateLimit, requestKey, sendSubmissionNotice } from "@/lib/security";

export async function POST(request: Request) {
  const key=await requestKey(); if(!await rateLimit(`form:${key}`))return NextResponse.json({error:"Too many notes in a short time. Try again in a minute."},{status:429});
  let raw:unknown;try{raw=await request.json()}catch{return NextResponse.json({error:"We couldn’t read that note. Please try again."},{status:400})}
  const parsed=submissionSchema.safeParse(raw);if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message??"Check the form and try again."},{status:400});
  if(parsed.data.website)return NextResponse.json({ok:true});
  try{
    const data={...parsed.data};delete data.website;
    const record=await prisma.submission.create({data:{...data,metadata:JSON.stringify({userAgent:request.headers.get("user-agent")?.slice(0,250)??""})}});
    await sendSubmissionNotice(`InteractUp ${data.type} enquiry`,{name:data.name,email:data.email,organization:data.organization,message:data.message,createdAt:record.createdAt});
    return NextResponse.json({ok:true,id:record.id},{status:201});
  }catch(error){console.error("Form submission failed",error);return NextResponse.json({error:"Your note didn’t go through. Please try again shortly."},{status:500})}
}
