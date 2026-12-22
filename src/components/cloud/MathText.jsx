import katex from "katex";

export function MathText({ children }) {
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(children) }} />;
}
