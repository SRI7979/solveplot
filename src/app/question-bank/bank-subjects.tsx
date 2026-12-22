"use client";

import { Check, Minus, X } from "lucide-react";
import type { BankQuestionSummary, BankSkill } from "@/lib/question-bank-types";
import type { QuestionBankProgress } from "@/lib/question-bank-progress";
import { bankAnsweredCount, bankSelectionState, toggleBankSkills } from "@/lib/question-bank-filters";
import BankDiagram from "./bank-diagram";
import BankSubsectionDropdown from "./bank-subsection-dropdown";
import { domainDetails } from "./bank-catalog-content";
import styles from "./bank-catalog.module.css";

export default function BankSubjects({ skills, catalog, progress, selected, onChange }: {
  skills: BankSkill[]; catalog: BankQuestionSummary[]; progress: QuestionBankProgress;
  selected: string[]; onChange: (value: string[]) => void;
}) {
  const domains = [...new Set(skills.map(skill => skill.domain))];

  return <section className={styles.subjects} aria-label="Math subjects">
    <div className={styles.subjectHeading}><p>{selected.length ? `${selected.length} subsections selected` : "All subjects included · Select one or more to narrow your practice"}</p>
      {selected.length > 0 && <button className={styles.reset} onClick={() => onChange([])}>Clear subjects<X size={14} aria-hidden="true" /></button>}
    </div>
    <div className={styles.domainGrid}>
      {domains.map(domain => {
        const details = domainDetails[domain];
        const ids = skills.filter(skill => skill.domain === domain).map(skill => skill.id);
        const rows = catalog.filter(q => ids.includes(q.skillId));
        const answered = bankAnsweredCount(rows, progress);
        const state = bankSelectionState(selected, ids);
        return <div key={domain} className={styles.domainCard} data-tone={details.tone} data-selected={state}>
          <button className={styles.domainSelect} aria-label={domain} aria-pressed={state} onClick={() => onChange(toggleBankSkills(selected, ids))}>
            <span className={styles.domainArt}><BankDiagram domain={domain} /><span className={styles.domainCount}>{rows.length} questions</span>
              <span className={styles.selectionMark} aria-hidden="true">{state === "mixed" ? <Minus size={15} /> : state ? <Check size={15} /> : null}</span>
            </span>
            <span className={styles.domainBody}><span className={styles.domainTitle}>{details.title}</span><span className={styles.domainDescription}>{details.description}</span>
              <span className={styles.domainProgressLabel}><span>{answered} of {rows.length} answered</span><span>{state === "mixed" ? "Some selected" : state ? "Selected" : ""}</span></span>
              <span className={styles.progressTrack}><span style={{ width: `${rows.length ? answered / rows.length * 100 : 0}%` }} /></span>
            </span>
          </button>
          <BankSubsectionDropdown domain={domain} skills={skills.filter(skill => skill.domain === domain)} catalog={catalog} progress={progress} selected={selected} onChange={onChange} />
        </div>;
      })}
    </div>
  </section>;
}
