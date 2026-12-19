"use client";
import { useState } from "react";
import { Share2,Check } from "lucide-react";
export default function ShareButton(){const [copied,setCopied]=useState(false);async function share(){try{if(navigator.share)await navigator.share({title:document.title,url:location.href});else{await navigator.clipboard.writeText(location.href);setCopied(true);setTimeout(()=>setCopied(false),1800)}}catch{}}return <button className="btn btn-ghost" onClick={share}><Share2 size={15}/>{copied?<><Check size={14}/> Link copied</>:"Share this listing"}</button>}
