"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Check,RotateCcw} from "lucide-react";
const storageKey="interactup-practice-checkins";
function dayKey(date:Date){return`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`}
function shift(key:string,days:number){const[y,m,d]=key.split("-").map(Number);return dayKey(new Date(y,m-1,d+days))}
export default function PracticeStreak(){
 const[today,setToday]=useState(""),[days,setDays]=useState<string[]>([]),[ready,setReady]=useState(false);
 useEffect(()=>{let active=true;queueMicrotask(()=>{if(!active)return;setToday(dayKey(new Date()));try{const value=JSON.parse(localStorage.getItem(storageKey)||"[]");if(Array.isArray(value))setDays(value.filter((d):d is string=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400))}catch{setDays([])}setReady(true)});return()=>{active=false}},[]);
 const checked=days.includes(today);
 const streak=useMemo(()=>{if(!today)return 0;let cursor=checked?today:shift(today,-1),count=0;const known=new Set(days);while(known.has(cursor)&&count<365){count++;cursor=shift(cursor,-1)}return count},[days,today,checked]);
 function checkIn(){if(!ready||checked)return;const next=[...new Set([...days,today])].sort().slice(-400);setDays(next);try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{}}
 function reset(){if(!window.confirm("Clear this browser’s self-reported practice history?"))return;setDays([]);localStorage.removeItem(storageKey)}
 return <div className="streak-panel surface card"><div><span className="eyebrow">ON THIS DEVICE ONLY</span><h2>Keep a small promise.</h2><p className="body-copy">Practice for at least 30 seconds, then check in. This is a self-reported habit tracker—not an official participation record. It never asks for microphone access.</p><div className="streak-count"><strong>{streak}</strong><span>day{streak===1?"":"s"} in a row</span></div><div className="streak-actions"><button className="btn btn-primary" disabled={!ready||checked} onClick={checkIn}>{checked?<><Check size={16}/>Practised today</>:"I practised today"}</button><Link className="btn btn-ghost" href="/booth">Open speaker booth ↗</Link><button className="btn-text" onClick={reset}><RotateCcw size={14}/>Clear my history</button></div><p className="field-help" aria-live="polite">{!ready?"Loading your local check-ins…":checked?"Today is checked in on this device.":"No check-in for today yet."}</p></div><div className="streak-days" aria-label="Recent practice check-ins">{Array.from({length:28},(_,i)=>{const date=today?shift(today,i-27):`pending-${i}`,has=ready&&days.includes(date);return <span key={date} className={has?"streak-day checked":"streak-day"} role="img" aria-label={today?`${date}${has?" practice check-in":" no check-in"}`:"Loading saved check-ins"}>{has?<Check size={12}/>:""}</span>})}</div></div>
}
