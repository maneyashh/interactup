"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import sampleToolContent from "@/data/sample-tool-content.json";

type QuizInitiative = { slug: string; title: string; href: string | null };
const questions = sampleToolContent.pathfinderQuestions;
const matches = sampleToolContent.pathfinderMatches;

export default function Quiz({ initiatives = [] }: { initiatives?: QuizInitiative[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const select = (value: string) => {
    const next = [...answers, value];
    setAnswers(next);
    if (next.length === questions.length) setDone(true);
    else setStep(next.length);
  };
  const recommendationReasons = [
    { slug: matches.profiles[answers[0] as keyof typeof matches.profiles], reason: `Profile: ${questions[0].answers.find((answer) => answer.value === answers[0])?.label ?? "your profile"}` },
    { slug: matches.priorities[answers[1] as keyof typeof matches.priorities], reason: `Priority: ${questions[1].answers.find((answer) => answer.value === answers[1])?.label ?? "your priority"}` },
    { slug: matches.commitments[answers[2] as keyof typeof matches.commitments], reason: `Commitment: ${questions[2].answers.find((answer) => answer.value === answers[2])?.label ?? "your availability"}` },
  ];
  const recommendations = [...new Map(recommendationReasons.map(({ slug }) => [slug, { item: initiatives.find((item) => item.slug === slug), reasons: recommendationReasons.filter((match) => match.slug === slug).map((match) => match.reason) }])).values()].filter((match): match is { item: QuizInitiative; reasons: string[] } => Boolean(match.item));
  const restart = () => { setStep(0); setAnswers([]); setDone(false); };

  return <section className="surface tool-card" style={{ maxWidth: 850 }}>
    <span className="eyebrow">A small compass · 3 questions</span>
    {done ? <>
      <h2 className="section-title" style={{ fontSize: "clamp(34px,5vw,64px)" }}>A place to begin.</h2>
      <p className="body-copy">These are exploratory starting points based on your answers—not an official assessment or eligibility decision. Current schedules and availability need to be confirmed with InteractUp.</p>
      <p className="field-help" role="note">Initiative names are listed by InteractUp; this sample recommendation mapping is not an official assessment. <a href={matches.source} target="_blank" rel="noopener noreferrer">View the official source ↗</a></p>
      <div className="grid-3" style={{ margin: "28px 0" }}>
        {recommendations.length ? recommendations.map(({ item, reasons }, index) => <Link className="surface card" style={{ padding: 24, borderRadius: 20 }} key={item.slug} href={item.href || `/programs#${item.slug}`}>
          <span className="mono">0{index + 1} / INITIATIVE</span><h3 style={{ fontSize: 22 }}>{item.title}</h3><p className="field-help">Suggested from: {reasons.join(" · ")}</p><span className="btn-text">Explore initiative <ArrowRight size={15} /></span>
        </Link>) : <Link className="surface card" style={{ padding: 24, borderRadius: 20 }} href="/programs"><span className="mono">A GOOD PLACE TO START</span><h3 style={{ fontSize: 22 }}>Explore InteractUp initiatives</h3><span className="btn-text">See all initiatives <ArrowRight size={15} /></span></Link>}
      </div>
      <a className="btn btn-ghost" href="https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0" target="_blank" rel="noopener noreferrer">Ask the community on WhatsApp ↗</a>
      <button className="btn btn-ghost" style={{ marginLeft: 10 }} onClick={restart}><RotateCcw size={15} /> Start again</button>
    </> : <>
      <div className="quiz-progress" role="progressbar" aria-label="Pathfinder progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={step}><span style={{ width: `${(step / questions.length) * 100}%` }} /></div>
      <p className="mono">QUESTION 0{step + 1} / 0{questions.length}</p>
      <h2 style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1.08, letterSpacing: "-.04em" }}>{questions[step].question}</h2>
      <div style={{ marginTop: 20 }}>{questions[step].answers.map(({ label, value }) => <button className="quiz-option" key={value} onClick={() => select(value)}>{label}<ArrowRight size={16} style={{ float: "right" }} /></button>)}</div>
      {step > 0 && <button className="btn btn-ghost" style={{ marginTop: 12 }} onClick={() => { setStep((current) => current - 1); setAnswers((current) => current.slice(0, -1)); }}>Back</button>}
    </>}
  </section>;
}
