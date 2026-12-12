// Downloads the current TFT set's item icons into public/tft/items. Run once per patch: node scripts/tft-icons.mts
import { mkdir, rm, writeFile } from "node:fs/promises";

const CDRAGON = "https://raw.communitydragon.org/latest";
const OUT = "public/tft/items";
const LIST = "src/lib/tft/item-icons.json";
const PARALLEL = 8;

async function json(url: string, init?: RequestInit): Promise<unknown> {
	const res = await fetch(url, init);
	if (!res.ok) throw new Error(`${res.status} for ${url}`);
	const text = await res.text();
	// OP.GG's MCP may answer as a one-event stream
	return JSON.parse(text.match(/^data: (.*)$/m)?.[1] ?? text);
}

// The items OP.GG lists are the current set's; CommunityDragon also holds every earlier set's
const reply = (await json("https://mcp-api.op.gg/mcp", {
	method: "POST",
	headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
	body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "tft_list_item_combinations", arguments: {} } }),
})) as { result: { content: { text: string }[] } };
const current = (JSON.parse(reply.result.content[0].text) as { data: { apiName: string }[] }).data.map((i) => i.apiName);

const cdragon = (await json(`${CDRAGON}/cdragon/tft/en_us.json`)) as { items: { apiName: string; icon: string | null }[] };
const icons = new Map(cdragon.items.filter((i) => i.icon).map((i) => [i.apiName, `${CDRAGON}/game/${i.icon!.toLowerCase().replace(/\.tex$/, ".png")}`]));

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const saved: string[] = [];
const queue = current.filter((key) => icons.has(key));
await Promise.all(
	Array.from({ length: PARALLEL }, async () => {
		for (let key = queue.shift(); key; key = queue.shift()) {
			const res = await fetch(icons.get(key)!);
			if (!res.ok) continue;
			await writeFile(`${OUT}/${key}.png`, Buffer.from(await res.arrayBuffer()));
			saved.push(key);
		}
	}),
);
await writeFile(LIST, JSON.stringify(saved.sort(), null, "\t") + "\n");
console.log(`${saved.length} of ${current.length} item icons saved to ${OUT}`);
