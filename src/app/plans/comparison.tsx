import { Art } from "./art";
import { CircleCheck } from "lucide-react";
import Image from "next/image";
function Marks({ files }: { files: string[] }) {
  return (
    <span className={s.marks}>
      {files.map((file) => (
        <Image
          unoptimized
          key={file}
          src={file === "solveplot" ? "/images/cloud/logo.svg" : "/plan-marks/" + file + ".ico"}
          width={32}
          height={32}
          alt=""
        />
      ))}
    </span>
  );
}
import s from "./plans.module.css";

const rows = [
  ["Four timed, two-module Math tests", "", "Via Bluebook", "By course"],
  ["Next module based on your first six answers", "", "Varies", "By course"],
  ["Retry a miss in 1, 3 or 7 days", "", "Varies", "Varies"],
  ["Five-minute Rush with streak scoring", "", "Varies", "Varies"],
  ["Three end-of-course tests", "Request a quiz", "Course tests", "By course"],
  ["Answer elimination and review flags", "", "Varies", "By course"],
  ["Question navigator with live answer status", "", "Varies", "By course"],
  ["First-try accuracy and pace tracking", "", "Varies", "Varies"],
  ["Saved practice history by skill", "", "Varies", "By course"],
  ["Vocabulary queue based on past answers", "", "Varies", "By course"],
  ["Daily review from missed questions", "", "Varies", "Varies"],
  ["SAT Math and English", "Prompt-based", "Both subjects", "By course"],
  ["SAT Math Solver", "Prompt-based", "Varies", "Varies"],
  ["Photo and typed math problems", "Model dependent", "Varies", "Varies"],
  ["Step-by-step algebra solutions", "Prompt-based", "Worked examples", "By course"],
  ["Desmos calculator walkthroughs", "Prompt-based", "Varies", "Varies"],
  ["Challenge bank for tough SAT questions", "Generated", "Skill practice", "By course"],
  ["Practice analysis by skill", "", "Skill practice", "By course"],
  ["Question Remix", "Prompt-based", "Varies", "Varies"],
  ["Study plan by SAT date", "Prompt-based", "Self-directed", "Varies"],
  ["Practice questions", "Generated", "Skill practice", "By course"],

  ["Interactive Desmos lessons", "Varies", "Varies", "Varies"],
  ["Question-by-question AI help", "Prompt-based", "Varies", "Varies"],
  ["Mistake notebook", "", "Varies", "Varies"],

  ["Custom practice sets", "Prompt-based", "Varies", "Varies"],
  ["Saved calculator tricks", "Varies", "Varies", "Varies"],
  ["Printable topic guides", "Generated", "Varies", "By course"],
  ["Flashcards and quizzes", "Prompt-based", "Quizzes", "Varies"],

  ["Vocabulary review", "Prompt-based", "In context", "Varies"],
];
export function Comparison() {
  return (
    <section className={s.compare}>
      <h2>
        Your SAT prep, <em>all together</em>
      </h2>
      <p>A chat can explain the question. SolvePlot also keeps track of what happened next.</p>
      <div className={s.journey}>
        <div>
          <Art kind="lessons" />
          <strong>Miss a question</strong>
          <span>Find it in your mistake notebook.</span>
        </div>
        <div>
          <Art kind="tutor" />
          <strong>Find the tricky step</strong>
          <span>Ask Tutor right beside the problem.</span>
        </div>
        <div>
          <Art kind="progress" />
          <strong>Try it again</strong>
          <span>Schedule a retry or Remix the skill.</span>
        </div>
      </div>
      <div className={s.scroll} tabIndex={0} role="region" aria-label="Compare SAT prep tools">
        <table>
          <thead>
            <tr>
              <th scope="col">Study tools</th>
              <th scope="col">
                <Marks files={["claude.ai"]} />
                Standard AI chat
              </th>
              <th scope="col">
                <Marks files={["www.khanacademy.org"]} />
                Khan Academy
              </th>
              <th scope="col">
                <Marks files={["www.kaptest.com", "www.princetonreview.com"]} />
                Prep courses
              </th>
              <th scope="col">
                <Marks files={["solveplot"]} />
                SolvePlot
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...cells]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {cells.map((cell, i) => (
                  <td key={i} aria-label={cell === "" ? "Manual setup or tracking" : undefined}>
                    {cell === "Varies" ? <span aria-label="Varies by provider">—</span> : cell}
                  </td>
                ))}
                <td>
                  <CircleCheck aria-label="Included" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        AI chat means a plain conversation without connected tools. A blank means you handle setup or tracking
        yourself. A dash means availability varies or is unverified. SolvePlot shows Pro and SAT pass
        features.{" "}
        <a href="https://satsuite.collegeboard.org/practice/khan-academy">Khan Academy and Bluebook guide</a>
      </p>
    </section>
  );
}
