import { describe, expect, it } from "vitest";
import { pickName } from "./names";

const stored = { gameName: "Stored", tagLine: "EUW" };

describe("pickName", () => {
	it("prefers the Account name", () => {
		expect(pickName({ gameName: "Real", tagLine: "TAG" }, stored)).toEqual({ gameName: "Real", tagLine: "TAG" });
	});

	it("treats an empty Account name as unnamed", () => {
		expect(pickName({ gameName: "", tagLine: "" }, stored)).toEqual(stored);
	});

	it("gives null without any name", () => {
		expect(pickName(null, null)).toBeNull();
	});
});
