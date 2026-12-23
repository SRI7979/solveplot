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
  ["SAT Math and English", "Prompt-based", "Both subjects", "By course"],
  ["SAT Math Solver", "Prompt-based", "Varies", "Varies"],
  ["Photo and typed math problems", "Model dependent", "Varies", "Varies"],
  ["Step-by-step algebra solutions", "Prompt-based", "Worked examples", "By course"],
  ["Desmos calculator walkthroughs", "Prompt-based", "Varies", "Varies"],
  ["Challenge bank for tough SAT questions", "Generated", "Skill practice", "By course"],
  ["Practice analysis by skill", "Prompt-based", "Skill practice", "By course"],
  ["Question Remix", "Prompt-based", "Varies", "Varies"],
  ["Study plan by SAT date", "Prompt-based", "Self-directed", "Varies"],
  ["Practice questions", "Generated", "Skill practice", "By course"],
  ["Timed practice", "Varies", "Via Bluebook", "Varies"],
  ["Study planning", "Prompt-based", "Self-directed", "By course"],
  ["Interactive Desmos lessons", "Varies", "Varies", "Varies"],
  ["Question-by-question AI help", "Prompt-based", "Varies", "Varies"],
  ["Mistake notebook", "Varies", "Varies", "Varies"],
  ["Five-minute question sprints", "Prompt-based", "Varies", "Varies"],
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
      <p>Practice, get unstuck and review your mistakes. Your browser can finally retire a few tabs.</p>
      <div className={s.scroll} tabIndex={0} role="region" aria-label="Compare SAT prep tools">
        <table>
          <thead>
            <tr>
              <th scope="col">Study tools</th>
              <th scope="col">
                <Marks files={["claude.ai"]} />
                AI chatbots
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
                  <td key={i}>{cell === "Varies" ? <span aria-label="Varies by provider">—</span> : cell}</td>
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
        A dash means availability varies or hasn’t been verified. SolvePlot shows the full feature set.{" "}
        <a href="https://satsuite.collegeboard.org/practice/khan-academy">Khan Academy and Bluebook guide</a>
      </p>
    </section>
  );
}
