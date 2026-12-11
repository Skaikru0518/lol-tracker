import { type Prisma } from "@prisma/client";
import { type ZodType } from "zod";
import { prisma } from "@/lib/server/db";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const FRESH_MS = DAY_MS;
const SERVE_STALE_MS = 7 * DAY_MS;
const KEEP_MS = 30 * DAY_MS;
const COOL_DOWN_MS = 10 * 60 * 1000;
const MAX_UNSAVED = 500;
// Raised when a stored shape changes, so old rows are fetched again instead of misread
const VERSION = "v1:";

export type CacheRow = { data: unknown; fetchedAt: number };
export interface CacheStore {
	get(key: string): Promise<CacheRow | null>;
	set(key: string, data: unknown, fetchedAt: number): Promise<void>;
	deleteBefore(time: number): Promise<number>;
}
export type Cached<T> = { data: T; fetchedAt: number };

/** Daily cache: fresh for a day, served while refreshing for a week, then fetched again. One load per key at a time, none for 10 minutes after a failure. */
export function createCache(store: CacheStore, now: () => number = Date.now) {
	const loading = new Map<string, Promise<Cached<unknown>>>();
	const failed = new Map<string, { at: number; error: unknown }>();
	// Holds answers the database would not take, so an outage there does not become a call to OP.GG per visitor
	const unsaved = new Map<string, CacheRow>();

	async function write<T>(key: string, data: T): Promise<Cached<T>> {
		const row = { data, fetchedAt: now() };
		try {
			await store.set(VERSION + key, data, row.fetchedAt);
			unsaved.delete(key);
		} catch (error) {
			console.error(`[builds-cache] saving ${key} failed:`, error);
			if (unsaved.size >= MAX_UNSAVED) unsaved.clear();
			unsaved.set(key, row);
		}
		return row;
	}

	/** The stored copy at any age; null when missing or of an older shape. */
	async function peek<T>(key: string, schema: ZodType<T>): Promise<Cached<T> | null> {
		const row =
			unsaved.get(key) ??
			(await store.get(VERSION + key).catch((error) => {
				console.error(`[builds-cache] reading ${key} failed:`, error);
				return null;
			}));
		const parsed = row && schema.safeParse(row.data);
		return parsed?.success ? { data: parsed.data, fetchedAt: row!.fetchedAt } : null;
	}

	function refresh<T>(key: string, load: () => Promise<T>): Promise<Cached<T>> {
		const pending = loading.get(key) as Promise<Cached<T>> | undefined;
		if (pending) return pending;
		const last = failed.get(key);
		if (last && now() - last.at < COOL_DOWN_MS) return Promise.reject(last.error);
		const run = load()
			.then((data) => {
				failed.delete(key);
				return write(key, data);
			})
			.catch((error) => {
				failed.set(key, { at: now(), error });
				console.error(`[builds-cache] loading ${key} failed:`, error);
				throw error;
			})
			.finally(() => loading.delete(key));
		loading.set(key, run);
		return run;
	}

	async function read<T>(key: string, schema: ZodType<T>, load: () => Promise<T>): Promise<Cached<T>> {
		const stored = await peek(key, schema);
		const age = stored ? now() - stored.fetchedAt : Infinity;
		if (stored && age < FRESH_MS) return stored;
		const fresh = refresh(key, load);
		if (!stored) return fresh;
		if (age >= SERVE_STALE_MS) return fresh.catch(() => stored);
		fresh.catch(() => undefined);
		return stored;
	}

	return { read, peek, write, prune: () => store.deleteBefore(now() - KEEP_MS) };
}

const prismaStore: CacheStore = {
	get: async (key) => {
		const row = await prisma.opggCache.findUnique({ where: { key } });
		return row && { data: row.data, fetchedAt: row.fetchedAt.getTime() };
	},
	set: async (key, data, time) => {
		const row = { data: data as Prisma.InputJsonValue, fetchedAt: new Date(time) };
		await prisma.opggCache.upsert({ where: { key }, update: row, create: { key, ...row } });
	},
	deleteBefore: async (time) => (await prisma.opggCache.deleteMany({ where: { fetchedAt: { lt: new Date(time) } } })).count,
};

export const opggCache = createCache(prismaStore);
