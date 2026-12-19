"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Copy, Check } from "lucide-react";
import sampleToolContent from "@/data/sample-tool-content.json";

const topics = sampleToolContent.practiceTopics.map(({ text }) => text);

export function SpeakerBooth() {
  const [active, setActive] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const [duration, setDuration] = useState(0);
  const [topic, setTopic] = useState(topics[0]);
  const [error, setError] = useState("");
  const [result, setResult] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognition = useRef<SpeechRecognition | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);
  const activeRef = useRef(false);
  const topicIndex = useRef(0);

  function finish() {
    if (!activeRef.current) return;
    activeRef.current = false;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const elapsed = Math.min(30, Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)));
    setDuration(elapsed);
    setSeconds(Math.max(0, 30 - elapsed));
    setActive(false);
    setResult(true);
    recognition.current?.stop();
  }

  useEffect(() => () => {
    activeRef.current = false;
    recognition.current?.stop();
    if (timer.current) clearInterval(timer.current);
  }, []);

  function start() {
    if (activeRef.current) return;
    setError("");
    setResult(false);
    setDuration(0);
    setSeconds(30);
    setTranscript("");
    setTopic(topics[topicIndex.current % topics.length]);
    topicIndex.current += 1;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Ctor) {
      const instance = new Ctor();
      recognition.current = instance;
      instance.continuous = true;
      instance.interimResults = true;
      instance.lang = "en-US";
      instance.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const phrase = event.results[i][0]?.transcript?.trim();
          if (phrase) parts.push(phrase);
        }
        setTranscript(parts.join(" "));
      };
      instance.onerror = (event) => {
        setError(event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission was declined. This round has stopped; you can still practise aloud without a scorecard."
          : "Speech recognition stopped unexpectedly. This round has ended; you can practise aloud without a scorecard.");
        finish();
      };
      instance.onend = () => {
        if (activeRef.current) {
          setError("Speech recognition ended before the timer. The round has stopped; you can practise aloud without a scorecard.");
          finish();
        }
      };
      try {
        instance.start();
      } catch {
        recognition.current = null;
        setError("Your browser couldn’t start microphone access. You can still practise aloud without a transcript.");
      }
    } else {
      setError("Live transcription isn’t available in this browser. The 30-second timer still works; nothing is recorded.");
    }
    startedAt.current = Date.now();
    activeRef.current = true;
    setActive(true);
    timer.current = setInterval(() => {
      const remaining = Math.max(0, 30 - Math.floor((Date.now() - startedAt.current) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) finish();
    }, 200);
  }

  function stop() { finish(); }
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wpm = duration ? Math.round(words.length * 60 / duration) : 0;
  const fillers = (transcript.match(/\b(um|uh|like|you know)\b/gi) || []).length;

  return <section className="surface tool-card"><span className="eyebrow">A private practice room</span><h2 style={{ fontSize: 32, letterSpacing: "-.04em", lineHeight: 1.05 }}>The 30-second booth</h2><p className="body-copy" style={{ fontSize: 15 }}>A topic, half a minute, and a moment to notice how you sound. Microphone access is optional. Audio stays in your browser and is not saved.</p><div className="tool-screen"><div><span className="mono">YOUR TOPIC</span><p style={{ fontSize: 20, maxWidth: 520 }}>{topic}</p></div><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}><span className="timer" aria-live="off">00:{String(seconds).padStart(2, "0")}</span>{active ? <button className="btn btn-primary" onClick={stop}><Square size={16} /> Finish</button> : <button className="btn btn-primary" onClick={start}><Mic size={16} /> Start challenge</button>}</div></div>{error && <p role="status" className="form-status">{error}</p>}{result && <div className="form-status success" role="status"><strong>Your practice, your pace.</strong><p>{words.length ? `${words.length} words captured locally in ${duration} seconds · about ${wpm} words per minute · ${fillers} possible filler words noticed.` : "No transcript was available for this round. That’s fine — showing up to practise is the win."}</p><p className="field-help">A lightweight browser transcript, not a judgement or certified assessment. Speech recognition may include interim words and can be inaccurate.</p><button className="btn btn-ghost" onClick={start}><RotateCcw size={15} /> Another round</button></div>}</section>;
}

export function StreakTool() {
  const [streak, setStreak] = useState(0), [best, setBest] = useState(0), [note, setNote] = useState("Your next win begins here.");
  return <section className="surface tool-card"><span className="eyebrow">Practice tracker</span><h2 style={{ fontSize: 32, letterSpacing: "-.04em" }}>Keep showing up.</h2><p className="body-copy" style={{ fontSize: 15 }}>A local practice counter inspired by InteractUp’s certificate streak system. This simulation doesn’t award an official certificate.</p><div className="tool-screen" style={{ minHeight: 220 }}><div><span className="mono">CURRENT RUN</span><div className="reach-number" style={{ fontSize: 100, marginTop: 14 }}>{streak}</div><span className="mono">PERSONAL BEST · {best}</span></div><p className="body-copy" style={{ fontSize: 14 }}>{note}</p></div><div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}><button className="btn btn-primary" onClick={() => { setStreak((value) => { const next = value + 1; setBest((record) => Math.max(record, next)); setNote("A new practice milestone. Keep the light on."); return next; }); }}>Log a win</button><button className="btn btn-ghost" onClick={() => setNote("A pause does not erase what you’ve learned. Start again when you’re ready.")}>Log a pause</button><button className="btn btn-ghost" onClick={() => { setStreak(0); setNote("A fresh page. Your best stays yours."); }}>Reset</button></div></section>;
}

export function LinkedInFormatter() {
  const [milestone, setMilestone] = useState("Speaking practice"), [win, setWin] = useState(""), [copied, setCopied] = useState(false);
  const output = win ? `I’m glad I showed up for ${milestone.toLowerCase()} with InteractUp.\n\n${win}\n\nSmall moments of practice make room for a stronger voice. #InteractUp #KeepShowingUp` : "Your milestone will appear here — in your own words.";
  return <section className="surface tool-card"><span className="eyebrow">Words for your next post</span><h2 style={{ fontSize: 32, letterSpacing: "-.04em" }}>Share a small win.</h2><p className="body-copy" style={{ fontSize: 15 }}>A simple formatter, not an official certificate or endorsement.</p><div className="form-grid" style={{ margin: "20px 0" }}><div className="field"><label htmlFor="milestone">Milestone</label><select id="milestone" value={milestone} onChange={(event) => setMilestone(event.target.value)}>{sampleToolContent.milestoneOptions.map(({ label }) => <option key={label}>{label}</option>)}</select></div><div className="field"><label htmlFor="win">Your win</label><input id="win" maxLength={180} value={win} onChange={(event) => setWin(event.target.value)} placeholder="What happened?" /></div></div><div className="tool-screen" style={{ minHeight: 150, whiteSpace: "pre-wrap", fontSize: 14 }}>{output}</div><button className="btn btn-ghost" style={{ marginTop: 15 }} onClick={async () => { try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } }}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy post"}</button></section>;
}

declare global { interface Window { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition } }
interface SpeechRecognition extends EventTarget { continuous: boolean; interimResults: boolean; lang: string; onresult: ((event: SpeechRecognitionEvent) => void) | null; onerror: ((event: SpeechRecognitionErrorEvent) => void) | null; onend: (() => void) | null; start(): void; stop(): void }
interface SpeechRecognitionEvent extends Event { results: SpeechRecognitionResultList }
interface SpeechRecognitionErrorEvent extends Event { error: string }
interface SpeechRecognitionResultList { length: number; [index: number]: SpeechRecognitionResult }
interface SpeechRecognitionResult { [index: number]: SpeechRecognitionAlternative }
interface SpeechRecognitionAlternative { transcript: string }
