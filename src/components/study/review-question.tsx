"use client";

import MathText from "@/components/math-text";
import type { Item } from "@/lib/study-tools";
import b from "@/app/question-bank/bank-exercise.module.css";
import { QuestionCard, QuestionChoices } from "./question-layout";
import PassageTable from "./reading-table";

export default function ReviewQuestion({
  item,
  number,
  given,
}: {
  item: Item;
  number: number;
  given?: string;
}) {
  const math = item.subject === "Math" && !item.id.startsWith("variant-");
  return (
    <div className={b.reviewFrame}>
      <QuestionCard
        number={number}
        skill={item.skill}
        difficulty={item.difficulty}
        passage={
          item.passage || item.table ? (
            <>
              {item.passage && <p className={b.prompt}>{item.passage}</p>}
              {item.table && <PassageTable table={item.table} />}
            </>
          ) : undefined
        }
      >
        <p className={b.prompt}>{math ? <MathText>{item.prompt}</MathText> : item.prompt}</p>
        {item.choices && (
          <QuestionChoices
            choices={item.choices}
            selected={given ? item.choices.indexOf(given) : -1}
            onPick={() => {}}
            disabled
            math={math}
            stateOf={(choice) =>
              choice === item.answer ? "correct" : choice === given ? "incorrect" : undefined
            }
          />
        )}
      </QuestionCard>
    </div>
  );
}
