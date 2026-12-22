import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { ChartLineUp } from "@phosphor-icons/react/dist/csr/ChartLineUp";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Copy } from "@phosphor-icons/react/dist/csr/Copy";
import { Cursor } from "@phosphor-icons/react/dist/csr/Cursor";
import { GraduationCap } from "@phosphor-icons/react/dist/csr/GraduationCap";
import { Action, destination } from "./Navigation.jsx";
import { PlaybackButton } from "./PlaybackButton.jsx";
import { usePlayback } from "./playback.js";

import { Sky } from "./Sky.jsx";
import { TestPlot } from "./Plots.jsx";
import { MathText } from "./MathText.jsx";

const questions = [
  [
    "Why does x + y equal 16?",
    "The theater sold 16 tickets. If x adults and y students each bought a ticket, then x + y = 16",
  ],
  [
    "Where do the 3 and 2 come from?",
    "An adult ticket costs $3 and a student ticket costs $2. The total for both groups is 3x + 2y = 41",
  ],
  [
    "How many adults bought tickets?",
    "At $2 each, 16 tickets would cost $32. Each adult paid $1 more, so the extra $9 came from 9 adults",
  ],
];

export function Tutor() {
  const [step, setStep] = useState(1);
  const [shown, setShown] = useState(true);
  const [engaged, setEngaged] = useState(false);
  const [copied, setCopied] = useState("");
  const [paused, setPaused] = useState(false);
  const { ref } = usePlayback(0.18, paused);
  const equation = step === 0 ? "x + y = 16" : "3x + 2y = 41";
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 1900);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyLine() {
    try {
      await navigator.clipboard.writeText(equation);
      setCopied("Copied");
    } catch {
      setCopied(equation);
    }
  }
  function advance() {
    setEngaged(true);
    setStep((step + 1) % questions.length);
    setCopied("");
  }
  return (
    <section className="feature wrap tutor" ref={ref} id="tutor">
      <div className="feature-copy">
        <span>AI Tutor</span>
        <h2>Ask about any step in a solution</h2>
        <p>Select Ask AI next to an equation to find out where a number came from or why that step works</p>
        <Action to="/solve">Try AI Tutor in the solver</Action>
      </div>
      <div className="tutor-scene stage">
        <Sky compact paused={paused} />
        <div className="ticket">
          <div className="ticket-shot">
            <div className="line-label">
              <span>{step === 0 ? 1 : 2}</span>
              <span>
                <small>Type</small>Enter line {step === 0 ? 1 : 2}
              </span>
            </div>
            <div className="ticket-tools">
              <button
                className="ask"
                aria-label="Ask AI about this example"
                aria-expanded={shown}
                onClick={() => {
                  setEngaged(true);
                  setShown(!shown);
                }}
              >
                <Image unoptimized width={32} height={32} alt="" src="/images/cloud/logo.svg" /> Ask AI
              </button>
              <button aria-label="Copy equation" onClick={copyLine}>
                {copied === "Copied" ? <Check weight="bold" className="copied" /> : <Copy />}
                <span role="status">{copied === "Copied" ? copied : "Copy"}</span>
              </button>
            </div>
            {copied && copied !== "Copied" && (
              <span role="status" className="copy-status">
                {copied}
              </span>
            )}
            <Cursor weight="fill" className="hand" aria-hidden />
          </div>
          <div className="ticket-equation" key={equation}>
            <MathText>{equation}</MathText>
          </div>
          <div className="ticket-context">
            A theater sold 16 tickets for $41. Adults paid $3 each and students paid $2 each
          </div>
        </div>
        {shown && (
          <div className={engaged ? "conversation immediate" : "conversation"}>
            <div key={step} aria-live="polite">
              <div className="prompt">{questions[step][0]}</div>
              <div className="response">
                <Image unoptimized width={32} height={32} src="/images/cloud/logo.svg" alt="SolvePlot" />
                <p>{questions[step][1]}</p>
              </div>
            </div>
            <button className="next-prompt" onClick={advance}>
              {questions[(step + 1) % questions.length][0]} <ArrowUpRight weight="bold" aria-hidden />
            </button>
          </div>
        )}
        <PlaybackButton label="tutor animation" paused={paused} toggle={() => setPaused(!paused)} />
      </div>
    </section>
  );
}

const tracks = {
  sat: {
    label: "SAT Math",
    url: "/learn?path=sat",
    topic: "Linear equations",
    text: "Choose a topic in algebra, advanced math, data analysis, or geometry and trigonometry. Each lesson includes a worked example and questions you can try on your own",
  },
  desmos: {
    label: "Desmos",
    url: "/learn",
    topic: "Graphing equations",
    text: "Learn how to graph equations, find intersections, and fit a curve to data. Follow along in the calculator built into each lesson",
  },
};

export function Learn() {
  const [track, setTrack] = useState("sat");
  const [paused, setPaused] = useState(false);
  const { ref, playing } = usePlayback(0.1, paused);
  const video = useRef(null);
  const lesson = tracks[track];

  useEffect(() => {
    const clip = video.current;
    if (playing)
      clip.play().catch((error) => {
        if (error.name !== "AbortError") setPaused(true);
      });
    else clip.pause();
    return () => clip.pause();
  }, [playing, track]);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(reduced.matches);
    update();
    reduced.addEventListener("change", update);
    return () => reduced.removeEventListener("change", update);
  }, []);

  return (
    <section className="wrap feature learn" id="learn" ref={ref}>
      <div className="feature-copy">
        <span>Learn</span>
        <h2>SAT Math and Desmos lessons</h2>
        <div role="group" aria-label="Learning path" className="switch">
          {Object.entries(tracks).map(([key, item]) => (
            <button key={key} aria-pressed={key === track} onClick={() => setTrack(key)}>
              {item.label}
            </button>
          ))}
        </div>
        <p key={track}>{lesson.text}</p>
        <Action to={lesson.url}>Explore {lesson.label} lessons</Action>
      </div>
      <div className="lesson-scene stage">
        <Sky compact paused={paused} />
        <video
          key={track}
          ref={video}
          muted
          playsInline
          loop
          disablePictureInPicture
          controlsList="nofullscreen"
          preload="none"
          aria-label={lesson.label + " lesson catalog preview"}
          poster={`/images/cloud/learn-${track}-desktop-poster.webp`}
          src={`/images/cloud/learn-${track}.mp4`}
        />
        <div className="tile cap" aria-hidden>
          <GraduationCap weight="duotone" />
        </div>
        <a className="lesson-tag" key={lesson.topic} href={destination(lesson.url)}>
          <span className="status-check">
            <Check weight="bold" />
          </span>
          <span>
            <small>{lesson.label}</small>
            {lesson.topic}
          </span>
        </a>
        <PlaybackButton label="lesson video" paused={paused} toggle={() => setPaused(!paused)} />
      </div>
    </section>
  );
}

export function Bank() {
  const [paused, setPaused] = useState(false);
  const { ref } = usePlayback(0.15, paused);
  return (
    <section className="wrap feature bank" id="question-bank" ref={ref}>
      <div className="feature-copy">
        <span>Question bank</span>
        <h2>Find questions by topic and difficulty</h2>
        <p>
          Build a practice set on quadratic equations or any other SAT Math topic. Filter by difficulty or try
          questions you missed last time
        </p>
        <Action to="/question-bank">Open question bank</Action>
        <Action to="/question-bank?question=qb-001">Try a sample question</Action>
      </div>
      <div className="bank-scene stage">
        <Sky compact paused={paused} />
        <a
          href={destination("/question-bank")}
          className="bank-preview"
          aria-label="Browse practice questions"
        >
          <Image
            unoptimized
            width={1280}
            height={720}
            loading="lazy"
            src="/images/cloud/question-bank.jpg"
            alt="SolvePlot’s question bank with four SAT Math subject areas"
          />
          <Image
            unoptimized
            width={1280}
            height={720}
            loading="lazy"
            className="selected-frame"
            src="/images/cloud/advanced-math.jpg"
            alt="Advanced math and Medium selected"
          />
          <Cursor weight="fill" className="hand" aria-hidden />
        </a>
        <div className="tile chart" aria-hidden>
          <ChartLineUp weight="duotone" />
        </div>
        <div className="matches" aria-hidden>
          <span>
            <Check weight="bold" /> Advanced math
          </span>
          <span>
            <Check weight="bold" /> Medium
          </span>
          <b>3 questions</b>
        </div>
        <PlaybackButton label="question bank animation" paused={paused} toggle={() => setPaused(!paused)} />
      </div>
    </section>
  );
}

export function Tests() {
  return (
    <section id="tests" className="tests wrap">
      <h2>Timed SAT Math practice tests</h2>
      <p>
        You have 35 minutes for each of the two modules. When you finish, you’ll get an estimated math score
        out of 800
      </p>
      <div className="test-pair">
        {[1, 2].map((n) => (
          <a href={destination("/practice-tests?section=" + n)} key={n}>
            <TestPlot number={n} />
            <div>
              <h3>
                Practice test {n} <ArrowUpRight aria-hidden weight="bold" />
              </h3>
              <span>44 questions · 70 min</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

const answers = [
  [
    "Can I use SolvePlot for free?",
    "Yes. Lessons, practice questions, the solver, and AI Tutor are free. There are limits on solves and tutor questions. If you reach a limit, you’ll see when you can try again",
  ],
  [
    "Do I need an account?",
    <>
      You can browse lessons and try a{" "}
      <a href={destination("/question-bank?question=qb-001")}>sample question</a> as a guest.{" "}
      <a href={destination("/login?mode=signup")}>Create an account</a> to solve your own problems, take
      tests, and save your progress
    </>,
  ],
  [
    "How do I enter a math problem?",
    "Type the full question or paste a screenshot into the solver. If you upload a photo, include any diagrams, tables, and answer choices. Use one question per image",
  ],
  [
    "Can I see the algebra too?",
    "Yes. If a solution includes an algebra explanation, open Other methods to compare the steps with the graph",
  ],
  [
    "Where can I find a problem I solved?",
    <>
      Reopen the solution in <a href={destination("/history")}>History</a>. If there’s a method you want to
      practice again, bookmark it and find it under <a href={destination("/tricks")}>Saved tricks</a>
    </>,
  ],
];

export function FAQ() {
  return (
    <section className="wrap faq" id="faq">
      <div>
        <h2>Common questions</h2>
        <Action to="/faq">View all FAQs</Action>
      </div>
      <div className="accordions">
        {answers.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <CaretDown aria-hidden weight="bold" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
