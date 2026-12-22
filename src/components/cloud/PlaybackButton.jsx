import { Play } from "@phosphor-icons/react/dist/csr/Play";
import { Pause } from "@phosphor-icons/react/dist/csr/Pause";

export function PlaybackButton({ paused, toggle, label }) {
  const Icon = paused ? Play : Pause;
  const title = (paused ? "Play " : "Pause ") + label;
  return (
    <button type="button" className="playback" onClick={toggle} aria-label={title} title={title}>
      <Icon weight="fill" aria-hidden />
    </button>
  );
}
