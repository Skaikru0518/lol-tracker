const TOKENS = /"(?:[^"\\]|\\[\s\S])*"|(\w+)\(|\)|\b(None|True|False)\b/g;
const WORDS: Record<string, string> = { None: "null", True: "true", False: "false" };

type Tagged = { $: string; a: unknown[] };

/** OP.GG's two answer formats as plain data: JSON, or `class X: a,b` header lines followed by positional constructors. */
export function parseOpggText(text: string): unknown {
	const body = text.trim();
	if (body.startsWith("{") || body.startsWith("[")) return JSON.parse(body);

	const split = body.search(/\r?\n\r?\n/);
	if (split < 0) throw new Error("No class header");
	const classes = new Map([...body.slice(0, split).matchAll(/^class (\w+): (.*)$/gm)].map((m) => [m[1], m[2].trim().split(",")]));
	const json = body.slice(split).replace(TOKENS, (token, name?: string, word?: string) => {
		if (token[0] === '"') return token.replace(/\r/g, "").replace(/\n/g, "\\n").replace(/\t/g, "\\t");
		if (name) return `{"$":"${name}","a":[`;
		return word ? WORDS[word] : "]}";
	});

	const build = (value: unknown): unknown => {
		if (Array.isArray(value)) return value.map(build);
		if (value === null || typeof value !== "object") return value;
		const { $: name, a: args } = value as Tagged;
		const fields = classes.get(name);
		if (!fields || fields.length !== args.length) throw new Error(`Unexpected ${name} with ${args.length} values`);
		return Object.fromEntries(fields.map((field, i) => [field, build(args[i])]));
	};
	return build(JSON.parse(json));
}
