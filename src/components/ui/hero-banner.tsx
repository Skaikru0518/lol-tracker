import { cn } from "@/lib/utils";
import { FadeInImage } from "./fade-in-image";

/** Splash-art header that fades into the page background; only the background layer clips, so overlays may extend past it. `art` keeps the picture clear except on the left and bottom, where the text sits. */
export function HeroBanner({
	splashUrl,
	objectPosition = "center 20%",
	className,
	fade = false,
	art = false,
	children,
}: {
	splashUrl?: string | null;
	objectPosition?: string;
	className?: string;
	fade?: boolean;
	art?: boolean;
	children: React.ReactNode;
}) {
	return (
		<div className={cn("relative isolate", className)}>
			<div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
				{splashUrl &&
					(fade ? (
						<FadeInImage key={splashUrl} src={splashUrl} className="absolute inset-0 size-full object-cover" style={{ objectPosition }} />
					) : (
						<img src={splashUrl} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition }} />
					))}
				{art ? (
					<>
						<div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/25 via-45% to-transparent to-70% max-sm:hidden" />
						<div className="absolute inset-0 bg-gradient-to-b from-transparent from-15% via-background/80 via-60% to-background sm:from-45% sm:via-75%" />
					</>
				) : (
					<>
						<div className="absolute inset-0 bg-gradient-to-r from-background via-background/60 to-background/90" />
						<div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-background" />
					</>
				)}
			</div>
			{children}
		</div>
	);
}
