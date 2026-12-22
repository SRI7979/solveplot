import { notFound } from "next/navigation";
import { CHECKPOINTS, getCheckpoint } from "@learn/lib/learn-checkpoints";
import CheckpointReader from "@learn/learn/checkpoint-reader";

export function generateStaticParams() { return CHECKPOINTS.map(({ id }) => ({ id })); }

export default async function Checkpoint({ params }: { params: Promise<{ id: string }> }) {
  const checkpoint = getCheckpoint((await params).id);
  if (!checkpoint) notFound();
  return <CheckpointReader checkpoint={checkpoint} progressScope="preview" />;
}
