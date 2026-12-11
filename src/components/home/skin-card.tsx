/** Splash card of one skin: the art, its name and a line under it. */
export function SkinCard({ splash, name, children }: { splash: string; name: string; children?: React.ReactNode }) {
	return (
		<li className="group relative aspect-video overflow-hidden rounded-md border">
			<img src={splash} alt={name} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
			<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/95 via-background/60 to-transparent px-3 pb-2 pt-6">
				<p title={name} className="truncate text-sm font-semibold text-foreground">{name}</p>
				{children}
			</div>
		</li>
	);
}
