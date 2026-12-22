"use client";
import { useState } from "react";
export function ExampleTutor() {
  const [open, setOpen] = useState(false);
  return <div className="example-tutor">
    <span>Try the explanation · sample response</span>
    <blockquote>The point is (7, 22). Read the <mark>x-coordinate</mark> for the answer.</blockquote>
    <button onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="sample-tutor">{open ? "Close explanation" : "Explain this step"}</button>
    {open && <div id="sample-tutor" className="sample-tutor-answer"><h3>Why is the answer 7, not 22?</h3><p>Coordinates are written (x, y). The first number tells you the horizontal position; the second tells you the height. The question asks for x, so read the first number: 7.</p><p className="sample-note">This is a prepared example. In your workspace, the tutor uses your selected step and question.</p></div>}
  </div>;
}
