import type { Metadata } from "next";
import { EventBrowser } from "@/components/event-browser";
import { PageHero } from "@/components/section";
import { getEvents } from "@/lib/data";
import Link from "next/link";
import { Bookmark } from "lucide-react";
export const metadata:Metadata={title:"Events & opportunities",description:"Explore the official InteractUp event and competition listings."};
export const dynamic="force-dynamic";
export default async function EventsPage(){const events=await getEvents();return <main id="main"><PageHero eyebrow="Events & opportunities" title="Find your next room." description="Explore event and competition listings linked by InteractUp. Check the organizer for current dates, availability, and eligibility."/><div className="container" style={{marginBottom:14}}><Link className="btn btn-ghost" href="/events/saved"><Bookmark size={15}/> Saved listings</Link></div><EventBrowser events={events}/></main>}
