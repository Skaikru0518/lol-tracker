"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Decorative image that fades in once it has loaded. */
export function FadeInImage({ className, ...props }: Omit<React.ComponentProps<"img">, "alt" | "onLoad" | "ref">) {
	const [loaded, setLoaded] = useState(false);
	return (
		<img
			{...props}
			alt=""
			// A cached or server-rendered image can finish before onLoad is attached
			ref={(img) => {
				if (img?.complete) setLoaded(true);
			}}
			onLoad={() => setLoaded(true)}
			className={cn("transition-opacity duration-500 motion-reduce:transition-none", loaded ? "opacity-100" : "opacity-0", className)}
		/>
	);
}
