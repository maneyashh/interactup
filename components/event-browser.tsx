"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bookmark, BookmarkCheck, Search } from "lucide-react";
import type { Event } from "@prisma/client";

function savedIds(allowedIds: Set<string>){try{const value: unknown=JSON.parse(localStorage.getItem("iu-saved-events")||"[]");return Array.isArray(value)?value.filter((item):item is string=>typeof item==="string"&&allowedIds.has(item)):[]}catch{return []}}
function subscribeToUrl(callback:()=>void){window.addEventListener("popstate",callback);window.addEventListener("iu:urlchange",callback);return()=>{window.removeEventListener("popstate",callback);window.removeEventListener("iu:urlchange",callback)}}
const getUrlSnapshot=()=>window.location.search;const getServerUrlSnapshot=()=>"";
export function EventCard({event, saved=false, onToggle}:{event:Event;saved?:boolean;onToggle?:(id:string)=>void}) {
 return <article className="event-card card spotlight" onMouseMove={e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--mx",`${e.clientX-r.left}px`);e.currentTarget.style.setProperty("--my",`${e.clientY-r.top}px`)}}>
  <Link href={`/events/${event.slug}`} aria-label={`View ${event.title}`}><Image src={event.image||"/gallery/speaking_battle.png"} fill sizes="(max-width:600px) 83vw, (max-width:980px) 45vw, 36vw" className="event-image" alt=""/></Link>
  <div className="event-content"><div className="event-meta"><span>{event.category}</span><span>{event.city||event.format}</span></div><h3><Link href={`/events/${event.slug}`}>{event.title}</Link></h3><p className="body-copy" style={{fontSize:14,margin:"0 0 14px",color:"#d1d1d5"}}>{event.excerpt}</p><div className="event-bottom"><Link href={`/events/${event.slug}`} className="btn-text">Explore activity <ArrowUpRight size={15}/></Link>{onToggle&&<button className="bookmark" aria-label={saved?"Remove saved event":"Save event"} aria-pressed={saved} onClick={()=>onToggle(event.id)}>{saved?<BookmarkCheck size={18}/>:<Bookmark size={18}/>}</button>}</div></div>
 </article>;
}
export function EventBrowser({events, savedOnly=false}:{events:Event[];savedOnly?:boolean}) {
 const router=useRouter();
 const [saved,setSaved]=useState<string[]>([]);
 const urlSearch=useSyncExternalStore(subscribeToUrl,getUrlSnapshot,getServerUrlSnapshot);const params=useMemo(()=>new URLSearchParams(urlSearch),[urlSearch]);
 const search=params.get("q")||"",category=params.get("category")||"",city=params.get("city")||"",format=params.get("format")||"",date=params.get("date")||"",sort=params.get("sort")||"featured";
 const validIds=useMemo(()=>new Set(events.map((event)=>event.id)),[events]);
 useEffect(()=>{let active=true;queueMicrotask(()=>{if(active)setSaved(savedIds(validIds))});return()=>{active=false}},[validIds]);
 function updateFilter(key:string,value:string){const next=new URLSearchParams(location.search);if(value&&!(key==="sort"&&value==="featured"))next.set(key,value);else next.delete(key);history.replaceState(null,"",`${location.pathname}${next.size?`?${next}`:""}`);dispatchEvent(new Event("iu:urlchange"))}
 function toggle(id:string){if(!validIds.has(id))return;const next=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];setSaved(next);try{localStorage.setItem("iu-saved-events",JSON.stringify(next))}catch{/* Saved listings are an optional browser convenience. */}}
 const categories=Array.from(new Set(events.map(e=>e.category))).sort();const cities=Array.from(new Set(events.map(e=>e.city).filter(Boolean) as string[])).sort();const formats=Array.from(new Set(events.map(e=>e.format))).sort();
 const filtered=events.filter(e=>(!savedOnly||saved.includes(e.id))&&(!search||`${e.title} ${e.category} ${e.excerpt} ${e.city||""}`.toLowerCase().includes(search.toLowerCase()))&&(!category||e.category===category)&&(!city||e.city===city)&&(!format||e.format===format)&&(!date||(e.startsAt!==null&&new Date(e.startsAt).toISOString().slice(0,7)===date))).sort((a,b)=>sort==="title"?a.title.localeCompare(b.title):sort==="date"?(a.startsAt?.getTime()??Infinity)-(b.startsAt?.getTime()??Infinity):Number(b.featured)-Number(a.featured));
 function clear(){history.replaceState(null,"",location.pathname);dispatchEvent(new Event("iu:urlchange"))}
 return <><div className="filterbar"><div className="container filters"><label style={{position:"relative"}}><Search size={16} style={{position:"absolute",left:15,top:15,color:"var(--text-3)"}}/><input className="filter-input" aria-label="Search activities" placeholder="Search activities" value={search} onChange={e=>updateFilter("q",e.target.value)} style={{paddingLeft:40}}/></label>
  <select aria-label="Category" className="filter-select" value={category} onChange={e=>updateFilter("category",e.target.value)}><option value="">All categories</option>{categories.map(x=><option key={x}>{x}</option>)}</select>
  <select aria-label="City" className="filter-select" value={city} onChange={e=>updateFilter("city",e.target.value)}><option value="">All cities</option>{cities.map(x=><option key={x}>{x}</option>)}</select>
  <select aria-label="Format" className="filter-select" value={format} onChange={e=>updateFilter("format",e.target.value)}><option value="">All formats</option>{formats.map(x=><option key={x}>{x}</option>)}</select>
  <input aria-label="Month" className="filter-select" type="month" value={date} onChange={e=>updateFilter("date",e.target.value)}/><select aria-label="Sort listings" className="filter-select" value={sort} onChange={e=>updateFilter("sort",e.target.value)}><option value="featured">Featured</option><option value="date">Date</option><option value="title">Name</option></select><button className="btn btn-ghost" style={{minHeight:44}} onClick={clear}>Clear</button></div></div>
  <div className="container content-section"><p className="mono" style={{marginBottom:24}} aria-live="polite" aria-atomic="true">{filtered.length} ACTIVIT{filtered.length===1?"Y":"IES"} · ASK INTERACTUP ABOUT CURRENT SCHEDULES</p>{filtered.length?<div className="event-grid">{filtered.map(e=><EventCard key={e.id} event={e} saved={saved.includes(e.id)} onToggle={toggle}/>)}</div>:<div className="empty-state"><span className="light-point"/><h2>{savedOnly?"Nothing saved yet.":"No activities in this light."}</h2><p>{savedOnly?"Bookmark a listing to keep it close.":"Try another search or clear the filters."}</p><button className="btn btn-primary" onClick={()=>savedOnly?router.push("/events"):clear()}>{savedOnly?"Explore events":"Reset filters"} <ArrowUpRight size={15}/></button></div>}</div>
 </>;
}
