import type { Metadata } from "next";
import { EventBrowser } from "@/components/event-browser";
import { PageHero } from "@/components/section";
import { getEvents } from "@/lib/data";
export const metadata:Metadata={title:"Saved events",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function SavedEvents(){return <main id="main"><PageHero eyebrow="Saved locally on this device" title="Keep a light on." description="Your bookmarks stay in this browser. They aren’t shared with InteractUp."/><EventBrowser events={await getEvents()} savedOnly/></main>}
