import { describe, expect, it } from "vitest";
import { parseOpggText } from "./opgg-text";

const HEAD = "class Root: data\nclass Data: name,items,tip\nclass Item: ids,play\n\n";

describe("parseOpggText", () => {
	it("rebuilds named objects from positional constructors", () => {
		expect(parseOpggText(`${HEAD}Root(Data("Cho'Gath (AP)",[Item([1,2],3)],None))`)).toEqual({
			data: { name: "Cho'Gath (AP)", items: [{ ids: [1, 2], play: 3 }], tip: null },
		});
	});

	it("keeps quotes, brackets, keywords and blank lines inside strings", () => {
		const tip = 'Say \\"no\\" to Item(1) or None\n\nand [E]';
		expect(parseOpggText(`${HEAD}Root(Data("x",[],"${tip}"))`)).toEqual({ data: { name: "x", items: [], tip: 'Say "no" to Item(1) or None\n\nand [E]' } });
	});

	it("passes plain JSON through", () => {
		expect(parseOpggText('{"data":{"a":[1]}}')).toEqual({ data: { a: [1] } });
	});

	it("rejects unknown classes, wrong argument counts and free text", () => {
		expect(() => parseOpggText(`${HEAD}Root(Other(1))`)).toThrow();
		expect(() => parseOpggText(`${HEAD}Root(Data("x",[]))`)).toThrow();
		expect(() => parseOpggText("Something went wrong")).toThrow();
	});
});
