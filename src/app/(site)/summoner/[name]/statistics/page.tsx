import { Suspense } from "react";
import { StatisticsTab } from "@/components/summoner/statistics/statistics-tab";

export default function SummonerStatisticsPage() {
	return (
		<Suspense>
			<StatisticsTab />
		</Suspense>
	);
}
