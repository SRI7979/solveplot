import SolvePlotLogo from "@/components/solveplot-logo";
import { WorkspaceAppearance } from "@/components/appearance-provider";
import { AuthForm } from "./auth-form";
import styles from "./page.module.css";

export const metadata = { title: "Sign in · SolvePlot preview" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const mode = params.mode === "signup" || params.mode === "forgot" ? params.mode : "signin";
  const next = typeof params.next === "string" && /^\/(solve|learn|history|tricks|settings|profile)(\/|\?|$)/.test(params.next) ? params.next : "/solve";
  return <WorkspaceAppearance className={styles.entry}><main className={styles.page}><SolvePlotLogo centered variant="workspace" /><section className={`${styles.card} appPageEnter`}><AuthForm mode={mode} next={next} key={mode} /></section></main></WorkspaceAppearance>;
}
