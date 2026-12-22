"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Action, Footer, Header } from "./Navigation.jsx";
import { Tutor, Learn, Bank, Tests, FAQ } from "./Features.jsx";
import { PlaybackButton } from "./PlaybackButton.jsx";
import { usePlayback } from "./playback.js";
import { Sky } from "./Sky.jsx";
import { Circle } from "@phosphor-icons/react/dist/csr/Circle";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { Cursor } from "@phosphor-icons/react/dist/csr/Cursor";
import { BookmarkSimple } from "@phosphor-icons/react/dist/csr/BookmarkSimple";
import { Infinity as InfinityLoop } from "@phosphor-icons/react/dist/csr/Infinity";
import { Timer } from "@phosphor-icons/react/dist/csr/Timer";
import { MathText } from "./MathText.jsx";
import { GraphTile } from "./Plots.jsx";

const plots = [
  {
    image: "quadratic-intersections",
    symbol: "x^2",
    prompt: (
      <>
        If <MathText>x^2 - 8x + 12 = 5</MathText>, what is the{" "}
        <em>
          greater value of <MathText>x</MathText>
        </em>
        ?
      </>
    ),
    alt: "The line y = 5 intersects the parabola at (1, 5) and (7, 5).",
    target: [87.2, 45],
    answer: "7",
  },
  {
    image: "systems-worked",
    symbol: "x+y",
    prompt: (
      <>
        If <MathText>x+y=12</MathText> and <MathText>2x-y=3</MathText>, what is the{" "}
        <em>
          value of <MathText>x</MathText>
        </em>
        ?
      </>
    ),
    alt: "The two lines intersect at (5, 7).",
    target: [50.1, 50.1],
    answer: "5",
  },
  {
    image: "systems-nonlinear",
    symbol: "y=4",
    prompt: (
      <>
        If <MathText>y=x^2</MathText> and <MathText>y=4</MathText>, what is the{" "}
        <em>
          positive value of <MathText>x</MathText>
        </em>
        ?
      </>
    ),
    alt: "The line y = 4 meets the parabola at (−2, 4) and (2, 4).",
    target: [75.1, 50.2],
    answer: "2",
  },
];

// Captured in SolvePlot's calculator workspace using saved solver runs on
// paraphrases of https://www.bedrockprep.com/problems (evals 026, 025, 028).
const examples = [
  {
    number: 8,
    name: "Find the other intercept",
    instruction: (
      <>
        The square root equals zero when the expression inside it does. Graph that expression in Desmos. Its
        zeros are <MathText>x=3</MathText> and <MathText>x=122</MathText>
      </>
    ),
    alt: "SolvePlot explains the radical equation alongside the Desmos graph with the intercept (122, 0) selected.",
    tint: "0deg",
  },
  {
    number: 7,
    name: "Fit a quadratic",
    instruction: (
      <>
        Use the three given values of <MathText>g(x)</MathText> and the rule that relates it to{" "}
        <MathText>f(x)</MathText> to fit a quadratic in Desmos. Then enter <MathText>f(0)</MathText> to get{" "}
        <MathText>-6</MathText>
      </>
    ),
    alt: "SolvePlot shows how to use the three known values and read f(0) = −6 on line four of Desmos.",
    tint: "-72deg",
  },
  {
    number: 23,
    name: "Substitute for 2x + y",
    instruction: (
      <>
        Group the terms to get <MathText>2(2x+y)^2+9(2x+y)</MathText>. Replace both copies of{" "}
        <MathText>2x+y</MathText> with <MathText>20</MathText> and you get <MathText>980</MathText>
      </>
    ),
    alt: "SolvePlot explains why the answer stays the same. Desmos finds p = 10 and q = 0 and evaluates the expression to 980.",
    tint: "54deg",
  },
];

function StudyTools({ symbol }) {
  return (
    <div className="study-tools" aria-hidden="true">
      <InfinityLoop className="orbit" weight="bold" />
      <div className="tile formula">
        <span key={symbol}>
          <MathText>{symbol}</MathText>
        </span>
      </div>
      <div className="tile graph-icon">
        <GraphTile />
      </div>
      <div className="tile timer">
        <Timer weight="duotone" />
      </div>
    </div>
  );
}

function GraphDemo({ paused }) {
  const { ref } = usePlayback(0, paused);
  const [index, setIndex] = useState(0);
  const plot = plots[index];

  return (
    <div ref={ref} className="demo">
      <StudyTools symbol={plot.symbol} />
      <div className="plot">
        {plots.map((p, i) => (
          <Image
            unoptimized
            width={1120}
            height={720}
            loading="eager"
            key={p.image}
            src={"/images/cloud/" + p.image + ".webp"}
            alt={p.alt}
            aria-hidden={index !== i}
            className={index === i ? "show" : ""}
          />
        ))}
        <div
          key={plot.image}
          className="target"
          aria-hidden="true"
          style={{ left: plot.target[0] + "%", top: plot.target[1] + "%" }}
        >
          <Circle className="ring" weight="bold" />
          <Circle className="point" weight="fill" />
          <Cursor className="pointer" weight="fill" />
        </div>
      </div>
      <div
        className="question"
        key={plot.image}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setIndex((i) => (i + 1) % plots.length);
        }}
      >
        <div className="question-title">
          Your problem <BookmarkSimple weight="regular" />
        </div>
        <div className="question-copy">{plot.prompt}</div>
      </div>
      <div className="answer" key={plot.answer}>
        <CheckCircle weight="fill" /> Answer <strong>{plot.answer}</strong>
      </div>
    </div>
  );
}

function Walkthrough() {
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const { ref } = usePlayback(0.15, paused);
  const active = examples[index];

  return (
    <section ref={ref} className="walk" id="solver" aria-labelledby="example-title">
      <h2 id="example-title">Step by step SAT Math solutions</h2>
      <div className="example">
        <div className="guide">
          <div className="captions">
            {examples.map((item, i) => (
              <div key={item.number} className="explanation" aria-hidden={index !== i}>
                <h3>{item.name}</h3>
                <p>{item.instruction}</p>
              </div>
            ))}
          </div>
          <div className="progress" role="group" aria-label="Worked examples">
            {examples.map((item, i) => (
              <button
                key={item.number}
                onClick={() => setIndex(i)}
                aria-label={item.name}
                aria-pressed={i === index}
              >
                <span>
                  {i === index && (
                    <span className="elapsed" onAnimationEnd={() => setIndex((i + 1) % examples.length)} />
                  )}
                </span>
              </button>
            ))}
            <PlaybackButton label="examples" paused={paused} toggle={() => setPaused(!paused)} />
          </div>
          <Action to="/solve">Open solver</Action>
        </div>
        <div className="window">
          <Sky compact paused={paused} tint={active.tint} />
          {examples.map((item, i) => (
            <div
              key={item.name}
              className={"workspace " + (index === i ? "front" : "")}
              aria-hidden={index !== i}
            >
              <Image
                unoptimized
                width={1280}
                height={720}
                alt={item.alt}
                src={`/images/cloud/bedrock-${item.number}.jpg`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Landing({ authenticated = false }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    // The browser may look for the fragment before React has mounted the sections.
    if (window.location.hash && window.scrollY === 0) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    }
  }, []);
  return (
    <>
      <Header authenticated={authenticated} />
      <main id="top">
        <section className={"hero" + (paused ? " still" : "")}>
          <Sky paused={paused} />
          <div className="intro">
            <div className="copy">
              <h1>
                Learn SAT Math
                <br />
                with SolvePlot
              </h1>
              <p>
                Study with SAT Math lessons and timed practice tests. Upload a question to see how to solve it
                by hand or in Desmos, then ask the AI tutor about any step
              </p>
              <div className="actions">
                <Action to="/solve" className="start">
                  Try SolvePlot free
                </Action>
                <Action to="/practice-tests" className="practice" arrow={false}>
                  Take a practice test
                </Action>
              </div>
            </div>
            <GraphDemo paused={paused} />
          </div>
          <PlaybackButton label="hero animation" paused={paused} toggle={() => setPaused(!paused)} />
        </section>
        <Walkthrough />
        <Tutor />
        <div className="light">
          <Learn />
          <Bank />
          <Tests />
          <FAQ />
        </div>
      </main>
      <Footer />
    </>
  );
}
