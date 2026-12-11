import { useQuery } from "@tanstack/react-query";
import { skinSalesSchema, type SkinSales } from "@/lib/validators/skin-sales";

/** Skins discounted in the shop this week. */
export function useSkinSales() {
	return useQuery<SkinSales>({
		queryKey: ["skin-sales"],
		queryFn: async () => {
			const res = await fetch("/api/skin-sales");
			if (!res.ok) throw new Error("Failed to fetch skin sales");
			return skinSalesSchema.parse(await res.json());
		},
		staleTime: 1000 * 60 * 60,
	});
}
