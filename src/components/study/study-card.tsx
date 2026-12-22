import Link from "next/link";
import { ChevronRight } from "lucide-react";
import StudyArt from "./study-art";
import s from "./study.module.css";

type Props = {
  scene: "math" | "english";
  title: string;
  caption: string;
  action: string;
  progress: number;
  href: string;
};

export default function StudyCard(props: Props) {
  const { scene, title, caption, action, progress } = props;
  const contents = (
    <>
      <span className={s.art}>
        <StudyArt scene={scene} />
      </span>
      <strong>{title}</strong>
      <span className={s.caption}>
        {caption}
        <span>{Math.round(progress * 100)}%</span>
      </span>

      <span className={s.track}>
        <span style={{ width: Math.min(100, progress * 100) + "%" }} />
      </span>
      <span className={s.open}>
        {action}
        <ChevronRight size={17} />
      </span>
    </>
  );
  return (
    <Link className={s.cover} data-scene={scene} href={props.href}>
      {contents}
    </Link>
  );
}
