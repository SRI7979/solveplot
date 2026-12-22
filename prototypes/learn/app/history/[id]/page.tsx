import PreviewShell from "@learn/components/preview-shell";
import SolverWorkspace from "../../solve/solver-workspace";
export const metadata = { title: "Saved problem | SolvePlot preview" };
export default async function SavedProblemPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <PreviewShell layout="workspace"><SolverWorkspace savedProblemId={id} /></PreviewShell>; }
