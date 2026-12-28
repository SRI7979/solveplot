import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SubjectArt from "./subject-art";
import s from "./study.module.css";

type Props = {
  scene: "math" | "english";
  action: string;
} & (
  | { href: string; caption: string; progress: number }
  | { onClick: () => void; disabled: boolean; children: ReactNode }
);

export default function StudyCard(props: Props) {
  const { scene, action } = props;
  const title = scene === "math" ? "Math" : "Reading & Writing";
  const contents = (
    <>
      <span className={s.art}>
        <SubjectArt math={scene === "math"} />
      </span>
      <strong>{title}</strong>
      {"href" in props ? (
        <>
          <span className={s.caption}>
            {props.caption}
            <span>{Math.round(props.progress * 100)}%</span>
          </span>
          <span className={s.track}>
            <span style={{ width: Math.min(100, props.progress * 100) + "%" }} />
          </span>
        </>
      ) : (
        props.children
      )}
      <span className={s.open}>
        {action}
        <ArrowRight size={17} />
      </span>
    </>
  );
  if ("href" in props) {
    return (
      <Link prefetch={false} className={s.cover} data-scene={scene} href={props.href}>
        {contents}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={s.cover}
      data-scene={scene}
      disabled={props.disabled}
      onClick={props.onClick}
      aria-label={title + " · " + action}
    >
      {contents}
    </button>
  );
}
