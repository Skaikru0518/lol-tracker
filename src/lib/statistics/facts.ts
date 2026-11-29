import { ROLE_LABELS, type Role } from "@/lib/performance/roles";
import { type MetricId } from "@/lib/performance/weights";
import { type Fact } from "@/lib/validators/statistics";

type Kind = "share" | "diff" | "rate" | "count" | "plain";

const METRIC_TEXT: Record<MetricId, { kind: Kind; unit: string }> = {
	goldDiffPerMin: { kind: "diff", unit: "gold/min" },
	xpDiffPerMin: { kind: "diff", unit: "XP/min" },
	csDiffPerMin: { kind: "diff", unit: "CS/min" },
	damageDiffPerMin: { kind: "diff", unit: "damage/min" },
	csPerMin: { kind: "rate", unit: "CS/min" },
	goldPerMin: { kind: "rate", unit: "gold/min" },
	kda: { kind: "plain", unit: "KDA" },
	deathsPerMin: { kind: "rate", unit: "deaths/min" },
	killParticipation: { kind: "share", unit: "kill participation" },
	damageShare: { kind: "share", unit: "damage share" },
	damageTakenShare: { kind: "share", unit: "damage taken share" },
	healShieldPerMin: { kind: "rate", unit: "heal & shield/min" },
	objectiveDamagePerMin: { kind: "rate", unit: "objective damage/min" },
	epicKills: { kind: "count", unit: "dragons and barons/game" },
	structureKills: { kind: "count", unit: "turrets and inhibitors/game" },
	steals: { kind: "count", unit: "steals/game" },
	visionPerMin: { kind: "rate", unit: "vision/min" },
	wardsPlacedPerMin: { kind: "rate", unit: "wards placed/min" },
	wardsKilledPerMin: { kind: "rate", unit: "wards cleared/min" },
	controlWards: { kind: "count", unit: "control wards/game" },
};

const number = (value: number) => {
	const abs = Math.abs(value);
	if (abs >= 10) return String(Math.round(abs));
	return String(abs < 1 ? Math.round(abs * 100) / 100 : Math.round(abs * 10) / 10);
};

export function metricText(metric: MetricId, value: number): string {
	const { kind, unit } = METRIC_TEXT[metric];
	if (kind === "share") return `${Math.round(value <= 1 ? value * 100 : value)}% ${unit}`;
	if (kind === "diff") return `${value < 0 ? "−" : "+"}${number(value)} ${unit} vs lane opponent`;
	return `${number(value)} ${unit}`;
}

export function rankText(percentile: number, role: Role): string {
	return percentile >= 50 ? `top ${Math.max(1, 100 - percentile)}% of ${ROLE_LABELS[role]} players` : `bottom ${Math.max(1, percentile)}%`;
}

export function factText(fact: Fact, role: Role): string {
	return `${metricText(fact.metric, fact.value)} · ${rankText(fact.percentile, role)}`;
}
