"use client";
import {usePreview} from "../plan-simulation";
import {locked} from "@/lib/billing/preview-gates";
import {blockFeature} from "@/components/preview-actions";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, Shuffle } from "lucide-react";
import type { Item } from "@/lib/study-tools";
import type { Session } from "./practice-tools";
import styles from "./study.module.css";

type Remix = { Player: typeof Session; questions: Item[]; host: Element };

type Props = { item: Item; className?: string; onOpenChange?: (active: boolean) => void };
export function RemixButton(props: Props) {
  return <RemixTrigger key={props.item.id} {...props} />;
}

function RemixTrigger({ item, className, onOpenChange }: Props) {
  const restricted = locked(usePreview(),"remix");
  const [batch, setBatch] = useState<Remix>();
  const [status, setStatus] = useState<"ready" | "loading" | "failed">("ready");
  useEffect(() => {
    if (restricted && batch) onOpenChange?.(false);
  }, [restricted,batch,onOpenChange]);
  const cursor = useRef(0);
  const token = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  async function open() {
    if (blockFeature("remix")) return;
    if (status === "loading") return;
    setStatus("loading");
    try {
      const [{ Session: Player }, response] = await Promise.all([
        import("./practice-tools"),
        fetch("/api/study/remix", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({item,start:cursor.current})}),
      ]);
      if(!response.ok)throw new Error("Remix unavailable");
      const variants:Item[]=await response.json();
      // Keep the host session mounted. A short, untimed set never changes its answers or score.
      const questions: Item[] = [];
      const key = (q: Item) => JSON.stringify([q.passage, q.table, q.prompt]);
      const seen = new Set([key(item)]);
      for (let tries = 0; tries < 6 && questions.length < 3; tries++) {
        const variant = variants[tries];
        cursor.current++;
        if (seen.has(key(variant))) continue;
        questions.push(variant);
        seen.add(key(variant));
      }
      if (!questions.length) throw new Error("No different example available");
      onOpenChange?.(true);
      // Stay outside the original form but inherit the workspace palette and typography.
      const host = trigger.current?.closest(".solveplot-shell > main, .solveplot-shell") ?? document.body;
      setBatch({ Player, questions, host });
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        data-help="remix"
        ref={trigger}
        className={className ?? styles.pill}
        aria-haspopup="dialog"
        aria-busy={status === "loading"}
        onClick={open}
      >
        {status === "loading" ? <LoaderCircle aria-hidden size={18} /> : <Shuffle aria-hidden size={18} />}
        <span aria-live="polite">
          {status === "loading" ? "Opening…" : status === "failed" ? "Retry Remix" : "Remix"}
        </span>
      </button>
      {!restricted && batch &&
        createPortal(
          <div
            style={{ display: "contents" }}
            onSubmit={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <batch.Player
              remix
              scope={"remix:" + token}
              pool={batch.questions}
              round={{ tool: "sets", questions: batch.questions, seconds: 0 }}
              record={() => {}}
              finish={() => {
                onOpenChange?.(false);
                setBatch(undefined);
                requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
              }}
            />
          </div>,
          batch.host,
        )}
    </>
  );
}
