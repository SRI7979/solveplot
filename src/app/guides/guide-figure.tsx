import Image from "next/image";
import { GUIDE_CALCULATOR_IMAGES } from "@/content/guide-calculator-images";
import styles from "./guides.module.css";

/** Captured from the real Desmos calculator with this example's expressions. */
export function GuideFigure({ imageId }: { imageId: keyof typeof GUIDE_CALCULATOR_IMAGES }) {
  const capture = GUIDE_CALCULATOR_IMAGES[imageId];
  return <figure className={styles.graphFigure}>
    <a className={styles.captureLink} href={capture.src} target="_blank" rel="noreferrer" aria-label={`Open full-size calculator screenshot: ${capture.alt}`}>
      <Image unoptimized src={capture.src} alt={capture.alt} width={capture.width} height={capture.height} sizes="(max-width: 760px) 100vw, 760px" />
    </a>
    <figcaption>{capture.caption}</figcaption>
  </figure>;
}
