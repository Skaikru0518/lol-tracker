import { BUILD_MODES, type BuildMode } from "@/lib/builds/url-state";
import { cn } from "@/lib/utils";
import { SEGMENT, segmentButton } from "./segment";

const LABELS: Record<BuildMode, string> = { soloq: "SoloQ", aram: "ARAM" };

export function ModeSwitch({ value, onChange, className }: { value: BuildMode; onChange: (mode: BuildMode) => void; className?: string }) {
	return (
		<div className={cn(SEGMENT, className)} role="group" aria-label="Game mode">
			{BUILD_MODES.map((mode) => (
				<button key={mode} type="button" onClick={() => onChange(mode)} aria-pressed={mode === value} className={segmentButton(mode === value)}>
					{LABELS[mode]}
				</button>
			))}
		</div>
	);
}
