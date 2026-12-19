import { Ot as attr, kt as clsx, o as derived, t as attr_class } from "./server2.js";
// src/lib/db/idb.ts
var DB_NAME = "trackfuel_v1";
var DB_VERSION = 1;
var STORES = [
	"profiles",
	"weight_logs",
	"food_logs",
	"custom_foods",
	"saved_meals",
	"weekly_checkins",
	"outbox",
	"meta"
];
var dbPromise = null;
function openDb() {
	if (dbPromise) return dbPromise;
	dbPromise = new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);
		req.onupgradeneeded = () => {
			const db = req.result;
			for (const store of STORES) if (!db.objectStoreNames.contains(store)) {
				const keyPath = store === "profiles" ? "user_id" : store === "meta" ? "key" : "id";
				db.createObjectStore(store, { keyPath });
			}
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
	return dbPromise;
}
function hasIdb() {
	return typeof indexedDB !== "undefined";
}
async function idbGetAll(store) {
	if (!hasIdb()) return [];
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const req = db.transaction(store, "readonly").objectStore(store).getAll();
		req.onsuccess = () => resolve(req.result ?? []);
		req.onerror = () => reject(req.error);
	});
}
async function idbGet(store, key) {
	if (!hasIdb()) return null;
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const req = db.transaction(store, "readonly").objectStore(store).get(key);
		req.onsuccess = () => resolve(req.result ?? null);
		req.onerror = () => reject(req.error);
	});
}
async function idbPut(store, value) {
	if (!hasIdb()) return;
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(store, "readwrite");
		tx.objectStore(store).put(value);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
	});
}
async function idbDelete(store, key) {
	if (!hasIdb()) return;
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(store, "readwrite");
		tx.objectStore(store).delete(key);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
	});
}
async function idbClearAll() {
	if (!hasIdb()) return;
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORES, "readwrite");
		for (const store of STORES) tx.objectStore(store).clear();
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
	});
}
async function enqueueOutbox(item) {
	await idbPut("outbox", item);
}
var isSupabaseConfigured = Boolean(void 0);
function getSupabase() {
	return null;
}
// src/lib/auth/auth.svelte.ts
var LOCAL_USER_KEY = "trackfuel_local_user_id";
function getOrCreateLocalUserId() {
	if (typeof localStorage === "undefined") return "local-user";
	const existing = localStorage.getItem(LOCAL_USER_KEY);
	if (existing) return existing;
	const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? `local-${crypto.randomUUID()}` : `local-${Date.now()}`;
	localStorage.setItem(LOCAL_USER_KEY, id);
	return id;
}
/**
* Email + password provider backed by Supabase Auth (PKCE).
* Future Google OAuth provider can implement `AuthProvider` and be registered here.
*/
var emailPasswordProvider = {
	id: "email",
	async signIn(credentials) {
		const supabase = getSupabase();
		if (!supabase || !credentials) return {
			user: null,
			error: "Cloud auth is not configured yet."
		};
		const { data, error } = await supabase.auth.signInWithPassword({
			email: credentials.email.trim(),
			password: credentials.password
		});
		if (error || !data.user) return {
			user: null,
			error: error?.message ?? "Sign in failed."
		};
		return {
			user: {
				id: data.user.id,
				email: data.user.email ?? null,
				providers: ["email"],
				isLocalOnly: false
			},
			error: null
		};
	},
	async signUp(credentials) {
		const supabase = getSupabase();
		if (!supabase) return {
			user: null,
			error: "Cloud auth is not configured yet."
		};
		const { data, error } = await supabase.auth.signUp({
			email: credentials.email.trim(),
			password: credentials.password
		});
		if (error) return {
			user: null,
			error: error.message
		};
		if (!data.user) return {
			user: null,
			error: "Could not create account."
		};
		if (!data.session) return {
			user: null,
			error: null,
			needsEmailConfirmation: true
		};
		return {
			user: {
				id: data.user.id,
				email: data.user.email ?? null,
				providers: ["email"],
				isLocalOnly: false
			},
			error: null
		};
	}
};
var AuthState = class {
	user = null;
	initialized = false;
	isConfigured = isSupabaseConfigured;
	async init() {
		if (this.initialized) return;
		const supabase = getSupabase();
		if (!supabase) {
			this.user = {
				id: getOrCreateLocalUserId(),
				email: null,
				providers: [],
				isLocalOnly: true
			};
			this.initialized = true;
			return;
		}
		const { data } = await supabase.auth.getSession();
		if (data.session?.user) this.user = {
			id: data.session.user.id,
			email: data.session.user.email ?? null,
			providers: ["email"],
			isLocalOnly: false
		};
		else this.user = null;
		supabase.auth.onAuthStateChange((_event, session) => {
			if (session?.user) this.user = {
				id: session.user.id,
				email: session.user.email ?? null,
				providers: ["email"],
				isLocalOnly: false
			};
			else this.user = null;
		});
		this.initialized = true;
	}
	async signInWithEmail(email, password) {
		const res = await emailPasswordProvider.signIn({
			email,
			password
		});
		if (res.user) this.user = res.user;
		return res;
	}
	async signUpWithEmail(email, password) {
		const res = await emailPasswordProvider.signUp({
			email,
			password
		});
		if (res.user) this.user = res.user;
		return res;
	}
	continueLocalOnly() {
		this.user = {
			id: getOrCreateLocalUserId(),
			email: null,
			providers: [],
			isLocalOnly: true
		};
	}
	async signOut() {
		const supabase = getSupabase();
		if (supabase) await supabase.auth.signOut();
		this.user = null;
	}
	async deleteAccount() {
		const supabase = getSupabase();
		if (supabase && this.user && !this.user.isLocalOnly) {
			const { error } = await supabase.rpc("delete_my_account");
			if (error) return { error: error.message };
			await supabase.auth.signOut();
		}
		await idbClearAll();
		if (typeof localStorage !== "undefined") localStorage.removeItem(LOCAL_USER_KEY);
		this.user = null;
		return { error: null };
	}
};
var authState = new AuthState();
// src/lib/adaptive/types.ts
var KCAL_PER_KG = 7700;
// src/lib/adaptive/bmr.ts
var ACTIVITY_MULTIPLIERS = {
	sedentary: 1.2,
	light: 1.375,
	moderate: 1.55,
	very: 1.725,
	extra: 1.9
};
var ACTIVITY_LABELS = {
	sedentary: {
		label: "Sedentary",
		detail: "Desk job, little structured exercise"
	},
	light: {
		label: "Lightly active",
		detail: "Light training 1–3 days/week"
	},
	moderate: {
		label: "Moderately active",
		detail: "Training 3–5 days/week"
	},
	very: {
		label: "Very active",
		detail: "Hard training 6–7 days/week"
	},
	extra: {
		label: "Extra active",
		detail: "Physical job + daily intense training"
	}
};
/**
* Mifflin-St Jeor equation for Basal Metabolic Rate (kcal/day).
*/
function calculateBmr(sex, weightKg, heightCm, age) {
	const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
	return Math.round(sex === "male" ? base + 5 : base - 161);
}
function calculateFormulaTdee(sex, weightKg, heightCm, age, activityLevel) {
	return Math.round(calculateBmr(sex, weightKg, heightCm, age) * ACTIVITY_MULTIPLIERS[activityLevel]);
}
/**
* Signed weekly rate: negative for lose, 0 for maintain, positive for gain.
*/
function normalizeGoalRate(goal, magnitudeKgPerWeek) {
	const mag = Math.abs(magnitudeKgPerWeek);
	if (goal === "maintain") return 0;
	return goal === "lose" ? -mag : mag;
}
function calculateTargetFromTdee(tdeeKcal, goalRateKgPerWeek, minFloorKcal = 1200) {
	const dailyAdjustment = goalRateKgPerWeek * KCAL_PER_KG / 7;
	return Math.max(minFloorKcal, Math.round(tdeeKcal + dailyAdjustment));
}
/**
* Evidence-based balanced macro split:
* - Protein: ~2.0 g/kg (loss) or ~1.8 g/kg (maintain/gain), clamped to reasonable share.
* - Fat: ~25% of calories (minimum 40g for hormonal health).
* - Carbs: remainder of calories.
*/
function calculateDefaultMacros(targetKcal, weightKg, goal) {
	const proteinPerKg = goal === "lose" ? 2 : 1.8;
	const maxProteinKcal = targetKcal * .4;
	const rawProteinG = Math.round(weightKg * proteinPerKg);
	const proteinG = Math.max(50, Math.min(rawProteinG, Math.round(maxProteinKcal / 4)));
	const fatG = Math.max(40, Math.round(targetKcal * .25 / 9));
	const remainingKcal = Math.max(0, targetKcal - proteinG * 4 - fatG * 9);
	return {
		proteinG,
		carbsG: Math.round(remainingKcal / 4),
		fatG
	};
}
// src/lib/adaptive/ema.ts
function daysBetweenIso(a, b) {
	const [ay, am, ad] = a.split("-").map(Number);
	const [by, bm, bd] = b.split("-").map(Number);
	const ta = Date.UTC(ay, am - 1, ad);
	const tb = Date.UTC(by, bm - 1, bd);
	return Math.round((tb - ta) / 864e5);
}
/**
* Computes an exponentially moving average (EMA) trend weight series.
* Handles multiple entries per date (keeps latest/average by using daily mean)
* and scales alpha gracefully across multi-day gaps so missed weigh-ins don't lag artificially.
*/
function computeWeightTrend(weights, alpha = .1) {
	if (weights.length === 0) return [];
	const byDate = /* @__PURE__ */ new Map();
	for (const w of weights) {
		if (!Number.isFinite(w.weightKg) || w.weightKg <= 0) continue;
		const list = byDate.get(w.date);
		if (list) list.push(w.weightKg);
		else byDate.set(w.date, [w.weightKg]);
	}
	const daily = [...byDate.entries()].map(([date, values]) => ({
		date,
		rawKg: values.reduce((sum, v) => sum + v, 0) / values.length
	})).sort((a, b) => a.date.localeCompare(b.date));
	if (daily.length === 0) return [];
	const result = [];
	let trend = daily[0].rawKg;
	let prevDate = daily[0].date;
	result.push({
		date: daily[0].date,
		rawKg: Number(daily[0].rawKg.toFixed(3)),
		trendKg: Number(trend.toFixed(3))
	});
	for (let i = 1; i < daily.length; i += 1) {
		const point = daily[i];
		const gapDays = Math.max(1, daysBetweenIso(prevDate, point.date));
		const effectiveAlpha = gapDays === 1 ? alpha : 1 - (1 - alpha) ** Math.min(gapDays, 7);
		trend = trend + effectiveAlpha * (point.rawKg - trend);
		prevDate = point.date;
		result.push({
			date: point.date,
			rawKg: Number(point.rawKg.toFixed(3)),
			trendKg: Number(trend.toFixed(3))
		});
	}
	return result;
}
// src/lib/adaptive/expenditure.ts
function shiftIso(dateIso, days) {
	const [y, m, d] = dateIso.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
function daysBetween(startIso, endIso) {
	const [sy, sm, sd] = startIso.split("-").map(Number);
	const [ey, em, ed] = endIso.split("-").map(Number);
	return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 864e5);
}
function clamp(v, min, max) {
	return Math.max(min, Math.min(max, v));
}
var DEFAULTS = {
	windowDays: 21,
	weightEmaAlpha: .1,
	minLoggedFraction: .7,
	minWeighIns: 6,
	blendFullDays: 10,
	tdeeSmoothAlpha: .35,
	maxWeeklyTargetDelta: 150,
	minTargetKcal: 1200
};
/**
* Pure adaptive expenditure engine.
*
* Core identity (over a rolling 14–28 day window):
*   TDEE_estimate = avg_daily_intake - (Δ trend_weight_kg × 7700) / days
*
* Notes:
* - Only logged food days count toward avg intake (unlogged days are NOT treated as 0 kcal).
* - Cardio and step counts are intentionally excluded because their energy cost is already
*   captured by observed intake and trend weight change (no double counting).
* - Early on (< ~10 usable days) or with limited history, the estimate blends with the
*   formula estimate and shifts smoothly toward observed data.
* - Requires ~70% logged days and a minimum number of weigh-ins; otherwise returns
*   `not_enough_data` and preserves the previous estimate and target.
*/
function evaluateAdaptiveExpenditure(input) {
	const cfg = {
		...DEFAULTS,
		...input.config
	};
	const windowDays = clamp(Math.round(cfg.windowDays), 14, 28);
	const startDate = shiftIso(input.asOfDate, -(windowDays - 1));
	const intakeByDate = /* @__PURE__ */ new Map();
	for (const row of input.intakes) {
		if (row.date < startDate || row.date > input.asOfDate) continue;
		if (!Number.isFinite(row.kcal) || row.kcal <= 0) continue;
		intakeByDate.set(row.date, (intakeByDate.get(row.date) ?? 0) + row.kcal);
	}
	const usableDays = intakeByDate.size;
	const windowTrend = computeWeightTrend(input.weights.filter((w) => w.date <= input.asOfDate), cfg.weightEmaAlpha).filter((p) => p.date >= startDate && p.date <= input.asOfDate);
	const weighInCount = windowTrend.length;
	const minRequiredDays = Math.ceil(windowDays * cfg.minLoggedFraction);
	const baseResult = {
		windowDays,
		usableDays,
		weighInCount,
		formulaTdeeKcal: Math.round(input.formulaTdeeKcal),
		prevTargetKcal: Math.round(input.previousTargetKcal)
	};
	if (usableDays < minRequiredDays || weighInCount < cfg.minWeighIns || windowTrend.length < 2) {
		const missing = [];
		if (usableDays < minRequiredDays) missing.push(`${usableDays}/${minRequiredDays} logged food days`);
		if (weighInCount < cfg.minWeighIns) missing.push(`${weighInCount}/${cfg.minWeighIns} weigh-ins`);
		return {
			...baseResult,
			status: "not_enough_data",
			trendStartKg: windowTrend[0]?.trendKg ?? null,
			trendEndKg: windowTrend[windowTrend.length - 1]?.trendKg ?? null,
			trendChangeKg: null,
			avgIntakeKcal: usableDays > 0 ? Math.round([...intakeByDate.values()].reduce((s, v) => s + v, 0) / usableDays) : null,
			rawEstimatedTdeeKcal: null,
			estimatedTdeeKcal: Math.round(input.previousTdeeKcal),
			newTargetKcal: Math.round(input.previousTargetKcal),
			deltaTargetKcal: 0,
			wasClamped: false,
			explanation: `Not enough data yet for an adaptive update (need at least ${minRequiredDays} logged days and ${cfg.minWeighIns} weigh-ins over ${windowDays} days; currently at ${missing.join(" and ")}). Keeping your previous target of ${Math.round(input.previousTargetKcal)} kcal.`
		};
	}
	const avgIntake = [...intakeByDate.values()].reduce((sum, v) => sum + v, 0) / usableDays;
	const firstTrend = windowTrend[0];
	const lastTrend = windowTrend[windowTrend.length - 1];
	const spanDays = Math.max(1, daysBetween(firstTrend.date, lastTrend.date));
	const trendChangeKg = lastTrend.trendKg - firstTrend.trendKg;
	const saneRawTdee = clamp(avgIntake - trendChangeKg * KCAL_PER_KG / spanDays, 1e3, 6500);
	const dataWeight = clamp((usableDays - (cfg.blendFullDays - 5)) / Math.max(1, cfg.blendFullDays), .25, 1);
	const isBlended = usableDays < cfg.blendFullDays || spanDays < 10;
	const blendedWeight = isBlended ? Math.min(dataWeight, spanDays / 14) : 1;
	const candidateTdee = blendedWeight * saneRawTdee + (1 - blendedWeight) * input.formulaTdeeKcal;
	const smoothedTdee = Math.round(input.previousTdeeKcal + cfg.tdeeSmoothAlpha * (candidateTdee - input.previousTdeeKcal));
	const dailyGoalAdjustment = input.goalRateKgPerWeek * KCAL_PER_KG / 7;
	const uncappedTarget = Math.round(smoothedTdee + dailyGoalAdjustment);
	const newTargetKcal = clamp(uncappedTarget, Math.max(cfg.minTargetKcal, Math.round(input.previousTargetKcal - cfg.maxWeeklyTargetDelta)), Math.round(input.previousTargetKcal + cfg.maxWeeklyTargetDelta));
	const wasClamped = newTargetKcal !== uncappedTarget;
	const deltaTargetKcal = newTargetKcal - Math.round(input.previousTargetKcal);
	const direction = Math.abs(trendChangeKg) < .05 ? "held steady" : trendChangeKg < 0 ? `dropped ${Math.abs(trendChangeKg).toFixed(2)} kg` : `rose ${trendChangeKg.toFixed(2)} kg`;
	const targetSummary = deltaTargetKcal === 0 ? `keeping your target at ${newTargetKcal} kcal/day` : `${deltaTargetKcal > 0 ? "raising" : "lowering"} your target by ${Math.abs(deltaTargetKcal)} kcal to ${newTargetKcal} kcal/day${wasClamped ? ` (capped at ±${cfg.maxWeeklyTargetDelta} kcal/week)` : ""}`;
	const blendNote = isBlended ? ` Since you're still early (${usableDays} logged days across ${spanDays} days of trend), this blends your data with your formula baseline.` : "";
	return {
		...baseResult,
		status: isBlended ? "blended" : "updated",
		trendStartKg: Number(firstTrend.trendKg.toFixed(3)),
		trendEndKg: Number(lastTrend.trendKg.toFixed(3)),
		trendChangeKg: Number(trendChangeKg.toFixed(3)),
		avgIntakeKcal: Math.round(avgIntake),
		rawEstimatedTdeeKcal: Math.round(saneRawTdee),
		estimatedTdeeKcal: smoothedTdee,
		newTargetKcal,
		deltaTargetKcal,
		wasClamped,
		explanation: `Over the last ${windowDays} days (${usableDays} logged days, ${weighInCount} weigh-ins), you averaged ${Math.round(avgIntake)} kcal/day and your trend weight ${direction} over ${spanDays} days. Your estimated expenditure is ~${smoothedTdee} kcal/day, so I'm ${targetSummary}.${blendNote}`
	};
}
// src/lib/db/sync.ts
var SYNC_TABLES = [
	"profiles",
	"weight_logs",
	"food_logs",
	"custom_foods",
	"saved_meals",
	"weekly_checkins"
];
function recordKey(table, record) {
	return String(table === "profiles" ? record.user_id : record.id);
}
/**
* Last-write-wins helper based on ISO `updated_at`.
*/
function isNewerOrEqual(incomingUpdatedAt, existingUpdatedAt) {
	if (!existingUpdatedAt) return true;
	return new Date(incomingUpdatedAt).getTime() >= new Date(existingUpdatedAt).getTime();
}
async function queueLocalWrite(table, record, isCloudUser) {
	await idbPut(table, record);
	if (!isCloudUser) return;
	const recordId = recordKey(table, record);
	await enqueueOutbox({
		id: `${table}:${recordId}`,
		table,
		recordId,
		payload: record,
		updatedAt: String(record.updated_at ?? (/* @__PURE__ */ new Date()).toISOString())
	});
}
/**
* Simple LWW sync:
* 1) Push pending offline outbox entries using upsert (conflict on primary key).
* 2) Pull rows updated since last sync cursor and merge with local cache via updated_at.
*/
async function syncWithSupabase(userId) {
	const supabase = getSupabase();
	if (!supabase) return {
		pushed: 0,
		pulled: 0,
		error: null
	};
	if (typeof navigator !== "undefined" && !navigator.onLine) return {
		pushed: 0,
		pulled: 0,
		error: "offline"
	};
	let pushed = 0;
	let pulled = 0;
	try {
		const sorted = [...await idbGetAll("outbox")].sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
		for (const item of sorted) {
			const conflictCol = item.table === "profiles" ? "user_id" : "id";
			const { error } = await supabase.from(item.table).upsert(item.payload, { onConflict: conflictCol });
			if (error) return {
				pushed,
				pulled,
				error: error.message
			};
			await idbDelete("outbox", item.id);
			pushed += 1;
		}
		const since = (await idbGet("meta", "last_sync_at"))?.value ?? "1970-01-01T00:00:00.000Z";
		const nextCursor = (/* @__PURE__ */ new Date()).toISOString();
		for (const table of SYNC_TABLES) {
			const { data, error } = await supabase.from(table).select("*").eq("user_id", userId).gte("updated_at", since);
			if (error) return {
				pushed,
				pulled,
				error: error.message
			};
			for (const remote of data ?? []) {
				const local = await idbGet(table, recordKey(table, remote));
				if (isNewerOrEqual(String(remote.updated_at ?? ""), local ? String(local.updated_at ?? "") : void 0)) {
					await idbPut(table, remote);
					pulled += 1;
				}
			}
		}
		await idbPut("meta", {
			key: "last_sync_at",
			value: nextCursor
		});
		return {
			pushed,
			pulled,
			error: null
		};
	} catch (err) {
		return {
			pushed,
			pulled,
			error: err instanceof Error ? err.message : "Sync failed"
		};
	}
}
async function getOutboxCount() {
	return (await idbGetAll("outbox")).length;
}
// src/lib/foodPresets/ethiopian.ts
/**
* Seed Ethiopian food presets with low / typical / high oil or niter kibbeh ranges.
* - Injera uses USDA FoodData Central (1 large ~127 g round sheet).
* - Shiro references Open Food Facts roasted chickpea flour base + oil/kibbeh stew range.
* - Prepared stews/platters without standardized FDC/OFF entries are marked `estimate`.
* Users can edit any preset locally or save items to Quick Log (`custom_foods`).
*/
var DEFAULT_ETHIOPIAN_PRESETS = [
	{
		id: "eth-injera",
		name: "Injera (per piece)",
		servingDesc: "1 large piece (~127 g)",
		source: "usda",
		sourceNote: "USDA FoodData Central (teff injera)",
		low: {
			kcal: 110,
			protein_g: 4.4,
			carbs_g: 23.2,
			fat_g: 1.1
		},
		typical: {
			kcal: 120,
			protein_g: 4.6,
			carbs_g: 25,
			fat_g: 1.2
		},
		high: {
			kcal: 155,
			protein_g: 5.5,
			carbs_g: 31,
			fat_g: 1.8
		}
	},
	{
		id: "eth-shiro",
		name: "Shiro Wat",
		servingDesc: "1 cup (~220 g)",
		source: "openfoodfacts",
		sourceNote: "Open Food Facts (shiro flour base) + oil/kibbeh range",
		low: {
			kcal: 195,
			protein_g: 10.5,
			carbs_g: 24,
			fat_g: 6.5
		},
		typical: {
			kcal: 265,
			protein_g: 11,
			carbs_g: 25,
			fat_g: 13.5
		},
		high: {
			kcal: 345,
			protein_g: 11,
			carbs_g: 26,
			fat_g: 22
		}
	},
	{
		id: "eth-misir-wat",
		name: "Misir Wat",
		servingDesc: "1 cup (~220 g)",
		source: "estimate",
		sourceNote: "Estimate (spiced red lentils + oil/berbere)",
		low: {
			kcal: 185,
			protein_g: 12,
			carbs_g: 30,
			fat_g: 2.5
		},
		typical: {
			kcal: 245,
			protein_g: 12,
			carbs_g: 31,
			fat_g: 8.5
		},
		high: {
			kcal: 325,
			protein_g: 12,
			carbs_g: 32,
			fat_g: 17
		}
	},
	{
		id: "eth-kik-alicha",
		name: "Kik Alicha",
		servingDesc: "1 cup (~220 g)",
		source: "estimate",
		sourceNote: "Estimate (yellow split peas + turmeric + oil)",
		low: {
			kcal: 190,
			protein_g: 11.5,
			carbs_g: 31,
			fat_g: 2.5
		},
		typical: {
			kcal: 250,
			protein_g: 11.5,
			carbs_g: 32,
			fat_g: 8.5
		},
		high: {
			kcal: 330,
			protein_g: 11.5,
			carbs_g: 33,
			fat_g: 17
		}
	},
	{
		id: "eth-gomen",
		name: "Gomen",
		servingDesc: "1 cup (~180 g)",
		source: "estimate",
		sourceNote: "Estimate (collard greens sautéed with aromatics & oil)",
		low: {
			kcal: 85,
			protein_g: 4,
			carbs_g: 9,
			fat_g: 4
		},
		typical: {
			kcal: 135,
			protein_g: 4,
			carbs_g: 9.5,
			fat_g: 9.5
		},
		high: {
			kcal: 205,
			protein_g: 4,
			carbs_g: 10,
			fat_g: 17
		}
	},
	{
		id: "eth-doro-wat",
		name: "Doro Wat",
		servingDesc: "1 serving (1–2 chicken pieces + egg + sauce)",
		source: "estimate",
		sourceNote: "Estimate (braised chicken, egg, berbere, niter kibbeh)",
		low: {
			kcal: 340,
			protein_g: 32,
			carbs_g: 10,
			fat_g: 19
		},
		typical: {
			kcal: 460,
			protein_g: 33,
			carbs_g: 11,
			fat_g: 31.5
		},
		high: {
			kcal: 610,
			protein_g: 33,
			carbs_g: 12,
			fat_g: 48
		}
	},
	{
		id: "eth-tibs",
		name: "Tibs (Beef/Lamb)",
		servingDesc: "1 serving (~200 g cooked)",
		source: "estimate",
		sourceNote: "Estimate (sautéed lean beef/lamb, onions, oil/kibbeh)",
		low: {
			kcal: 330,
			protein_g: 38,
			carbs_g: 7,
			fat_g: 16.5
		},
		typical: {
			kcal: 430,
			protein_g: 38,
			carbs_g: 8,
			fat_g: 27.5
		},
		high: {
			kcal: 560,
			protein_g: 37,
			carbs_g: 9,
			fat_g: 42
		}
	},
	{
		id: "eth-kitfo",
		name: "Kitfo",
		servingDesc: "1 serving (~180 g)",
		source: "estimate",
		sourceNote: "Estimate (minced lean beef + mitmita + niter kibbeh)",
		low: {
			kcal: 340,
			protein_g: 36,
			carbs_g: 2,
			fat_g: 21
		},
		typical: {
			kcal: 465,
			protein_g: 35,
			carbs_g: 2,
			fat_g: 35
		},
		high: {
			kcal: 620,
			protein_g: 34,
			carbs_g: 2.5,
			fat_g: 52.5
		}
	},
	{
		id: "eth-ayib",
		name: "Ayib",
		servingDesc: "1/2 cup (~110 g)",
		source: "estimate",
		sourceNote: "Estimate (fresh Ethiopian cottage cheese)",
		low: {
			kcal: 110,
			protein_g: 14,
			carbs_g: 3.5,
			fat_g: 4.5
		},
		typical: {
			kcal: 145,
			protein_g: 14,
			carbs_g: 4,
			fat_g: 8
		},
		high: {
			kcal: 190,
			protein_g: 13.5,
			carbs_g: 4,
			fat_g: 13
		}
	},
	{
		id: "eth-firfir",
		name: "Firfir",
		servingDesc: "1 plate (~280 g)",
		source: "estimate",
		sourceNote: "Estimate (shredded injera tossed in berbere sauce & kibbeh/oil)",
		low: {
			kcal: 310,
			protein_g: 9,
			carbs_g: 48,
			fat_g: 9
		},
		typical: {
			kcal: 410,
			protein_g: 9.5,
			carbs_g: 50,
			fat_g: 19
		},
		high: {
			kcal: 540,
			protein_g: 9.5,
			carbs_g: 52,
			fat_g: 32.5
		}
	},
	{
		id: "eth-dulet",
		name: "Dulet",
		servingDesc: "1 serving (~180 g)",
		source: "estimate",
		sourceNote: "Estimate (minced tripe/liver/beef sautéed with kibbeh & spices)",
		low: {
			kcal: 275,
			protein_g: 29,
			carbs_g: 5,
			fat_g: 15.5
		},
		typical: {
			kcal: 365,
			protein_g: 29,
			carbs_g: 5.5,
			fat_g: 25.5
		},
		high: {
			kcal: 485,
			protein_g: 28,
			carbs_g: 6,
			fat_g: 39
		}
	},
	{
		id: "eth-beyaynetu",
		name: "Beyaynetu Platter",
		servingDesc: "1 full platter (~2 injera + assorted fasting stews)",
		source: "estimate",
		sourceNote: "Estimate (2 injera + misir, shiro, kik, gomen, salad)",
		low: {
			kcal: 680,
			protein_g: 28,
			carbs_g: 112,
			fat_g: 13.5
		},
		typical: {
			kcal: 880,
			protein_g: 29,
			carbs_g: 116,
			fat_g: 33
		},
		high: {
			kcal: 1130,
			protein_g: 29.5,
			carbs_g: 120,
			fat_g: 59
		}
	},
	{
		id: "eth-sambusa",
		name: "Sambusa (Lentil)",
		servingDesc: "1 piece (~75 g)",
		source: "estimate",
		sourceNote: "Estimate (crispy fried pastry filled with spiced lentils)",
		low: {
			kcal: 145,
			protein_g: 5,
			carbs_g: 19,
			fat_g: 5.5
		},
		typical: {
			kcal: 185,
			protein_g: 5,
			carbs_g: 20,
			fat_g: 9.5
		},
		high: {
			kcal: 235,
			protein_g: 5,
			carbs_g: 21,
			fat_g: 14.5
		}
	}
];
function mergePresetOverrides(defaults, overrides) {
	return defaults.map((preset) => {
		const ov = overrides[preset.id];
		if (!ov) return preset;
		return {
			...preset,
			servingDesc: ov.servingDesc,
			low: { ...ov.low },
			typical: { ...ov.typical },
			high: { ...ov.high },
			isEdited: true
		};
	});
}
// src/lib/platform/web.ts
function readSafeAreaInset(prop) {
	if (typeof window === "undefined" || typeof getComputedStyle !== "function") return 0;
	const raw = getComputedStyle(document.documentElement).getPropertyValue(prop);
	const parsed = Number.parseFloat(raw);
	return Number.isFinite(parsed) ? parsed : 0;
}
// src/lib/platform/index.ts
var activePlatform = {
	name: "web",
	haptics: { async impact(style = "light") {
		if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
		const pattern = style === "success" ? [
			12,
			30,
			18
		] : style === "warning" ? [
			18,
			40,
			18
		] : style === "error" ? [
			28,
			35,
			28
		] : style === "heavy" ? 22 : style === "medium" ? 14 : 8;
		try {
			navigator.vibrate(pattern);
		} catch {}
	} },
	camera: {
		isAvailable() {
			return typeof navigator !== "undefined" && "mediaDevices" in navigator;
		},
		async scanBarcode() {
			return null;
		}
	},
	share: { async shareText(title, text) {
		if (typeof navigator !== "undefined" && typeof navigator.share === "function") try {
			await navigator.share({
				title,
				text
			});
			return true;
		} catch {
			return false;
		}
		if (typeof navigator !== "undefined" && navigator.clipboard) try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
		return false;
	} },
	files: {
		async saveFile(filename, content, mimeType) {
			if (typeof document === "undefined") return;
			const blob = new Blob([content], { type: mimeType });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
		},
		async pickFile(accept = "*/*") {
			if (typeof document === "undefined") return null;
			return new Promise((resolve) => {
				const input = document.createElement("input");
				input.type = "file";
				input.accept = accept;
				input.onchange = async () => {
					const file = input.files?.[0];
					if (!file) {
						resolve(null);
						return;
					}
					resolve({
						name: file.name,
						content: await file.text()
					});
				};
				input.oncancel = () => resolve(null);
				input.click();
			});
		}
	},
	notifications: {
		async requestPermission() {
			if (typeof Notification === "undefined") return "denied";
			return Notification.requestPermission();
		},
		async scheduleLocal(title, body, _at) {
			if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(title, { body });
		}
	},
	statusBar: { async setTheme(theme) {
		if (typeof document === "undefined") return;
		const color = theme === "dark" ? "#09090b" : "#f6f7f9";
		const meta = document.querySelector("meta[name=\"theme-color\"]");
		if (meta) meta.setAttribute("content", color);
	} },
	safeArea: { getInsets() {
		return {
			top: readSafeAreaInset("--sat"),
			right: readSafeAreaInset("--sar"),
			bottom: readSafeAreaInset("--sab"),
			left: readSafeAreaInset("--sal")
		};
	} }
};
function getPlatform() {
	return activePlatform;
}
// src/lib/units/convert.ts
var KG_TO_LB = 2.2046226218;
function kgToDisplay(kg, units) {
	return units === "lb" ? kg * KG_TO_LB : kg;
}
function displayToKg(value, units) {
	return units === "lb" ? value / KG_TO_LB : value;
}
function formatWeight(kg, units, decimals = 1) {
	return `${kgToDisplay(kg, units).toFixed(decimals)} ${units}`;
}
function formatWeightDelta(deltaKg, units, decimals = 2) {
	const v = kgToDisplay(deltaKg, units);
	return `${v > 0 ? "+" : ""}${v.toFixed(decimals)} ${units}`;
}
function todayIso() {
	const now = /* @__PURE__ */ new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function addDaysIso(dateIso, delta) {
	const [y, m, d] = dateIso.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}
function formatShortDate(dateIso) {
	const [y, m, d] = dateIso.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		timeZone: "UTC"
	});
}
function uuid() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
		const r = Math.random() * 16 | 0;
		return (c === "x" ? r : r & 3 | 8).toString(16);
	});
}
// src/lib/state/app.svelte.ts
function nowIso() {
	return (/* @__PURE__ */ new Date()).toISOString();
}
var AppState = class {
	profile = null;
	weights = [];
	foods = [];
	customFoods = [];
	savedMeals = [];
	checkins = [];
	presetOverrides = {};
	selectedDate = todayIso();
	theme = "dark";
	loading = true;
	syncing = false;
	pendingOutbox = 0;
	lastSyncError = null;
	isOnline = true;
	toasts = [];
	#activeWeights = derived(() => this.weights.filter((w) => !w.deleted_at).sort((a, b) => a.date.localeCompare(b.date)));
	get activeWeights() {
		return this.#activeWeights();
	}
	set activeWeights($$value) {
		return this.#activeWeights($$value);
	}
	#weightTrend = derived(() => computeWeightTrend(this.activeWeights.map((w) => ({
		date: w.date,
		weightKg: Number(w.weight_kg)
	})), .1));
	get weightTrend() {
		return this.#weightTrend();
	}
	set weightTrend($$value) {
		return this.#weightTrend($$value);
	}
	#latestWeightKg = derived(() => this.activeWeights.length > 0 ? Number(this.activeWeights[this.activeWeights.length - 1].weight_kg) : null);
	get latestWeightKg() {
		return this.#latestWeightKg();
	}
	set latestWeightKg($$value) {
		return this.#latestWeightKg($$value);
	}
	#latestTrendKg = derived(() => this.weightTrend.length > 0 ? this.weightTrend[this.weightTrend.length - 1].trendKg : null);
	get latestTrendKg() {
		return this.#latestTrendKg();
	}
	set latestTrendKg($$value) {
		return this.#latestTrendKg($$value);
	}
	#activeFoodsForDate = derived(() => this.foods.filter((f) => !f.deleted_at && f.date === this.selectedDate).sort((a, b) => a.updated_at.localeCompare(b.updated_at)));
	get activeFoodsForDate() {
		return this.#activeFoodsForDate();
	}
	set activeFoodsForDate($$value) {
		return this.#activeFoodsForDate($$value);
	}
	#dailyTotals = derived(() => {
		let kcal = 0;
		let protein = 0;
		let carbs = 0;
		let fat = 0;
		for (const f of this.activeFoodsForDate) {
			const s = Number(f.servings) || 1;
			kcal += Number(f.kcal) * s;
			protein += Number(f.protein_g) * s;
			carbs += Number(f.carbs_g) * s;
			fat += Number(f.fat_g) * s;
		}
		return {
			kcal: Math.round(kcal),
			protein: Math.round(protein),
			carbs: Math.round(carbs),
			fat: Math.round(fat)
		};
	});
	get dailyTotals() {
		return this.#dailyTotals();
	}
	set dailyTotals($$value) {
		return this.#dailyTotals($$value);
	}
	#activeCustomFoods = derived(() => this.customFoods.filter((f) => !f.deleted_at).sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name)));
	get activeCustomFoods() {
		return this.#activeCustomFoods();
	}
	set activeCustomFoods($$value) {
		return this.#activeCustomFoods($$value);
	}
	#activeSavedMeals = derived(() => this.savedMeals.filter((m) => !m.deleted_at).sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name)));
	get activeSavedMeals() {
		return this.#activeSavedMeals();
	}
	set activeSavedMeals($$value) {
		return this.#activeSavedMeals($$value);
	}
	#favoriteQuickLogs = derived(() => this.activeCustomFoods.filter((f) => f.is_favorite));
	get favoriteQuickLogs() {
		return this.#favoriteQuickLogs();
	}
	set favoriteQuickLogs($$value) {
		return this.#favoriteQuickLogs($$value);
	}
	#ethiopianPresets = derived(() => mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, this.presetOverrides));
	get ethiopianPresets() {
		return this.#ethiopianPresets();
	}
	set ethiopianPresets($$value) {
		return this.#ethiopianPresets($$value);
	}
	#units = derived(() => this.profile?.units ?? "kg");
	get units() {
		return this.#units();
	}
	set units($$value) {
		return this.#units($$value);
	}
	#isCloudUser = derived(() => Boolean(authState.user && !authState.user.isLocalOnly));
	get isCloudUser() {
		return this.#isCloudUser();
	}
	set isCloudUser($$value) {
		return this.#isCloudUser($$value);
	}
	toast(text, tone = "info") {
		const id = uuid();
		this.toasts = [...this.toasts, {
			id,
			text,
			tone
		}];
		setTimeout(() => {
			this.toasts = this.toasts.filter((t) => t.id !== id);
		}, 3e3);
	}
	applyTheme(mode) {
		this.theme = mode;
		if (typeof document !== "undefined") {
			document.documentElement.classList.toggle("light", mode === "light");
			document.documentElement.classList.toggle("dark", mode === "dark");
		}
		if (typeof localStorage !== "undefined") localStorage.setItem("trackfuel_theme", mode);
		getPlatform().statusBar.setTheme(mode);
	}
	async toggleTheme() {
		const next = this.theme === "dark" ? "light" : "dark";
		this.applyTheme(next);
		getPlatform().haptics.impact("light");
		if (this.profile) await this.updateProfile({ theme: next });
	}
	async loadFromCache() {
		this.loading = true;
		try {
			const userId = authState.user?.id;
			const [profiles, weights, foods, customFoods, savedMeals, checkins, outboxCount, presetMeta] = await Promise.all([
				idbGetAll("profiles"),
				idbGetAll("weight_logs"),
				idbGetAll("food_logs"),
				idbGetAll("custom_foods"),
				idbGetAll("saved_meals"),
				idbGetAll("weekly_checkins"),
				getOutboxCount(),
				idbGet("meta", "ethiopian_preset_overrides")
			]);
			const own = (arr) => userId ? arr.filter((r) => r.user_id === userId) : arr;
			this.profile = (userId ? profiles.find((p) => p.user_id === userId) : profiles[0]) ?? null;
			this.weights = own(weights);
			this.foods = own(foods);
			this.customFoods = own(customFoods);
			this.savedMeals = own(savedMeals);
			this.checkins = own(checkins).sort((a, b) => b.date.localeCompare(a.date));
			this.pendingOutbox = outboxCount;
			this.presetOverrides = presetMeta?.value ?? {};
			if (this.profile?.theme) this.applyTheme(this.profile.theme);
			else if (typeof localStorage !== "undefined") {
				const storedTheme = localStorage.getItem("trackfuel_theme");
				if (storedTheme === "light" || storedTheme === "dark") this.applyTheme(storedTheme);
			}
		} finally {
			this.loading = false;
		}
	}
	async syncNow() {
		if (!authState.user || authState.user.isLocalOnly || this.syncing) return;
		this.syncing = true;
		try {
			const res = await syncWithSupabase(authState.user.id);
			this.lastSyncError = res.error;
			this.pendingOutbox = await getOutboxCount();
			if (res.pulled > 0) await this.loadFromCache();
		} finally {
			this.syncing = false;
		}
	}
	async completeOnboarding(input) {
		const userId = authState.user?.id;
		if (!userId) return;
		const signedRate = normalizeGoalRate(input.goal, input.rate_magnitude_kg_per_week);
		const formulaTdee = calculateFormulaTdee(input.sex, input.weight_kg, input.height_cm, input.age, input.activity_level);
		const targetKcal = calculateTargetFromTdee(formulaTdee, signedRate);
		const macros = calculateDefaultMacros(targetKcal, input.weight_kg, input.goal);
		const now = nowIso();
		const record = {
			user_id: userId,
			plan_id: "free",
			sex: input.sex,
			age: Math.round(input.age),
			height_cm: Number(input.height_cm.toFixed(2)),
			activity_level: input.activity_level,
			goal: input.goal,
			target_rate_kg_per_week: Number(signedRate.toFixed(2)),
			units: input.units,
			theme: this.theme,
			target_kcal: targetKcal,
			protein_g: macros.proteinG,
			carbs_g: macros.carbsG,
			fat_g: macros.fatG,
			estimated_tdee_kcal: formulaTdee,
			onboarding_completed: true,
			updated_at: now
		};
		this.profile = record;
		await queueLocalWrite("profiles", record, this.isCloudUser);
		await this.logWeight(todayIso(), input.weight_kg, "Starting weight");
		getPlatform().haptics.impact("success");
		this.toast(`Target set to ${targetKcal} kcal/day`, "success");
		await this.syncNow();
	}
	async updateProfile(patch) {
		if (!this.profile) return;
		const updated = {
			...this.profile,
			...patch,
			updated_at: nowIso()
		};
		this.profile = updated;
		await queueLocalWrite("profiles", updated, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async logWeight(date, weightKg, note = "") {
		const userId = authState.user?.id;
		if (!userId) return;
		const record = {
			id: this.weights.find((w) => !w.deleted_at && w.date === date)?.id ?? uuid(),
			user_id: userId,
			date,
			weight_kg: Number(weightKg.toFixed(3)),
			note: note.trim(),
			updated_at: nowIso(),
			deleted_at: null
		};
		this.weights = [...this.weights.filter((w) => w.id !== record.id), record];
		await queueLocalWrite("weight_logs", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		getPlatform().haptics.impact("light");
		await this.syncNow();
	}
	async deleteWeight(id) {
		const target = this.weights.find((w) => w.id === id);
		if (!target) return;
		const record = {
			...target,
			deleted_at: nowIso(),
			updated_at: nowIso()
		};
		this.weights = this.weights.map((w) => w.id === id ? record : w);
		await queueLocalWrite("weight_logs", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async addFoodLog(input) {
		const userId = authState.user?.id;
		if (!userId) return;
		const record = {
			id: uuid(),
			user_id: userId,
			date: input.date ?? this.selectedDate,
			meal_slot: input.meal_slot,
			name: input.name.trim(),
			kcal: Number(input.kcal),
			protein_g: Number(input.protein_g),
			carbs_g: Number(input.carbs_g),
			fat_g: Number(input.fat_g),
			servings: Number(input.servings ?? 1),
			source_food_id: input.source_food_id ?? null,
			updated_at: nowIso(),
			deleted_at: null
		};
		this.foods = [...this.foods, record];
		await queueLocalWrite("food_logs", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		getPlatform().haptics.impact("light");
		await this.syncNow();
	}
	async updateFoodLog(id, patch) {
		const target = this.foods.find((f) => f.id === id);
		if (!target) return;
		const record = {
			...target,
			...patch,
			updated_at: nowIso()
		};
		this.foods = this.foods.map((f) => f.id === id ? record : f);
		await queueLocalWrite("food_logs", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async deleteFoodLog(id) {
		const target = this.foods.find((f) => f.id === id);
		if (!target) return;
		const record = {
			...target,
			deleted_at: nowIso(),
			updated_at: nowIso()
		};
		this.foods = this.foods.map((f) => f.id === id ? record : f);
		await queueLocalWrite("food_logs", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		getPlatform().haptics.impact("medium");
		await this.syncNow();
	}
	async saveCustomFood(input) {
		const userId = authState.user?.id;
		if (!userId) return;
		const existing = input.id ? this.customFoods.find((f) => f.id === input.id) : null;
		const record = {
			id: existing?.id ?? uuid(),
			user_id: userId,
			name: input.name.trim(),
			serving_desc: input.serving_desc.trim() || "1 serving",
			kcal: Number(input.kcal),
			protein_g: Number(input.protein_g),
			carbs_g: Number(input.carbs_g),
			fat_g: Number(input.fat_g),
			is_favorite: input.is_favorite ?? existing?.is_favorite ?? false,
			updated_at: nowIso(),
			deleted_at: null
		};
		this.customFoods = [...this.customFoods.filter((f) => f.id !== record.id), record];
		await queueLocalWrite("custom_foods", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async toggleCustomFoodFavorite(id) {
		const target = this.customFoods.find((f) => f.id === id);
		if (!target) return;
		await this.saveCustomFood({
			...target,
			is_favorite: !target.is_favorite
		});
		getPlatform().haptics.impact("light");
	}
	async deleteCustomFood(id) {
		const target = this.customFoods.find((f) => f.id === id);
		if (!target) return;
		const record = {
			...target,
			deleted_at: nowIso(),
			updated_at: nowIso()
		};
		this.customFoods = this.customFoods.map((f) => f.id === id ? record : f);
		await queueLocalWrite("custom_foods", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async saveMeal(input) {
		const userId = authState.user?.id;
		if (!userId) return;
		const existing = input.id ? this.savedMeals.find((m) => m.id === input.id) : null;
		const record = {
			id: existing?.id ?? uuid(),
			user_id: userId,
			name: input.name.trim(),
			items: input.items,
			is_favorite: input.is_favorite ?? existing?.is_favorite ?? false,
			updated_at: nowIso(),
			deleted_at: null
		};
		this.savedMeals = [...this.savedMeals.filter((m) => m.id !== record.id), record];
		await queueLocalWrite("saved_meals", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	async logSavedMeal(meal, mealSlot) {
		for (const item of meal.items) await this.addFoodLog({
			meal_slot: mealSlot,
			name: item.name,
			kcal: item.kcal,
			protein_g: item.protein_g,
			carbs_g: item.carbs_g,
			fat_g: item.fat_g,
			servings: item.servings
		});
		this.toast(`Logged "${meal.name}"`, "success");
	}
	async deleteSavedMeal(id) {
		const target = this.savedMeals.find((m) => m.id === id);
		if (!target) return;
		const record = {
			...target,
			deleted_at: nowIso(),
			updated_at: nowIso()
		};
		this.savedMeals = this.savedMeals.map((m) => m.id === id ? record : m);
		await queueLocalWrite("saved_meals", record, this.isCloudUser);
		this.pendingOutbox = await getOutboxCount();
		await this.syncNow();
	}
	computeCheckin(windowDays = 21) {
		if (!this.profile) return null;
		const refWeight = this.latestTrendKg ?? this.latestWeightKg ?? 75;
		const formulaTdee = calculateFormulaTdee(this.profile.sex, refWeight, this.profile.height_cm, this.profile.age, this.profile.activity_level);
		const dailyTotals = /* @__PURE__ */ new Map();
		for (const f of this.foods) {
			if (f.deleted_at) continue;
			const kcal = Number(f.kcal) * (Number(f.servings) || 1);
			dailyTotals.set(f.date, (dailyTotals.get(f.date) ?? 0) + kcal);
		}
		return evaluateAdaptiveExpenditure({
			asOfDate: todayIso(),
			intakes: [...dailyTotals.entries()].map(([date, kcal]) => ({
				date,
				kcal
			})),
			weights: this.activeWeights.map((w) => ({
				date: w.date,
				weightKg: Number(w.weight_kg)
			})),
			formulaTdeeKcal: formulaTdee,
			previousTdeeKcal: this.profile.estimated_tdee_kcal,
			previousTargetKcal: this.profile.target_kcal,
			goalRateKgPerWeek: this.profile.target_rate_kg_per_week,
			config: { windowDays }
		});
	}
	async applyCheckin(result) {
		const userId = authState.user?.id;
		if (!userId || !this.profile) return;
		const record = {
			id: uuid(),
			user_id: userId,
			date: todayIso(),
			window_days: result.windowDays,
			usable_days: result.usableDays,
			weigh_in_count: result.weighInCount,
			trend_start_kg: result.trendStartKg,
			trend_end_kg: result.trendEndKg,
			trend_change_kg: result.trendChangeKg,
			avg_intake_kcal: result.avgIntakeKcal,
			formula_tdee_kcal: result.formulaTdeeKcal,
			estimated_tdee_kcal: result.estimatedTdeeKcal,
			prev_target_kcal: result.prevTargetKcal,
			new_target_kcal: result.newTargetKcal,
			status: result.status,
			explanation: result.explanation,
			applied: result.status !== "not_enough_data",
			updated_at: nowIso()
		};
		this.checkins = [record, ...this.checkins];
		await queueLocalWrite("weekly_checkins", record, this.isCloudUser);
		if (record.applied) {
			const refWeight = this.latestTrendKg ?? this.latestWeightKg ?? 75;
			const macros = calculateDefaultMacros(result.newTargetKcal, refWeight, this.profile.goal);
			await this.updateProfile({
				estimated_tdee_kcal: result.estimatedTdeeKcal,
				target_kcal: result.newTargetKcal,
				protein_g: macros.proteinG,
				carbs_g: macros.carbsG,
				fat_g: macros.fatG
			});
			getPlatform().haptics.impact("success");
			this.toast(`Updated target to ${result.newTargetKcal} kcal/day`, "success");
		} else {
			this.toast("Check-in saved (kept previous target)", "info");
			await this.syncNow();
		}
	}
	async saveEthiopianPresetOverride(presetId, override) {
		const next = {
			...this.presetOverrides,
			[presetId]: override
		};
		this.presetOverrides = next;
		await idbPut("meta", {
			key: "ethiopian_preset_overrides",
			value: next
		});
		getPlatform().haptics.impact("light");
	}
	async resetEthiopianPreset(presetId) {
		const next = { ...this.presetOverrides };
		delete next[presetId];
		this.presetOverrides = next;
		await idbPut("meta", {
			key: "ethiopian_preset_overrides",
			value: next
		});
	}
	exportJson() {
		return JSON.stringify({
			app: "TrackFuel",
			exportedAt: nowIso(),
			profile: this.profile,
			weights: this.weights,
			foods: this.foods,
			customFoods: this.customFoods,
			savedMeals: this.savedMeals,
			checkins: this.checkins
		}, null, 2);
	}
};
var appState = new AppState();
// src/components/Icon.svelte
function Icon($$renderer, $$props) {
	let { name, size = 20, strokeWidth = 1.9, class: className = "", filled = false } = $$props;
	$$renderer.push(`<svg${attr("width", size)}${attr("height", size)} viewBox="0 0 24 24"${attr("fill", filled ? "currentColor" : "none")} stroke="currentColor"${attr("stroke-width", strokeWidth)} stroke-linecap="round" stroke-linejoin="round"${attr_class(clsx(className))} aria-hidden="true">`);
	if (name === "home") $$renderer.push(`<!--[0--><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5"></path>`);
	else if (name === "scale") $$renderer.push(`<!--[1--><rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M8 9a4 4 0 0 1 8 0"></path><path d="m12 9 2-2"></path><line x1="8" y1="16" x2="16" y2="16"></line>`);
	else if (name === "checkin") $$renderer.push(`<!--[2--><path d="M3 12h4l3-7 4 14 3-7h4"></path>`);
	else if (name === "foods") $$renderer.push(`<!--[3--><path d="M4 3v7a3 3 0 0 0 6 0V3"></path><path d="M7 3v18"></path><path d="M16 3v18"></path><path d="M16 3a4 4 0 0 1 4 4v5h-4"></path>`);
	else if (name === "settings") $$renderer.push(`<!--[4--><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.09H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"></path>`);
	else if (name === "plus") $$renderer.push(`<!--[5--><path d="M12 5v14M5 12h14"></path>`);
	else if (name === "trash") $$renderer.push(`<!--[6--><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>`);
	else if (name === "edit") $$renderer.push(`<!--[7--><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"></path>`);
	else if (name === "star") $$renderer.push(`<!--[8--><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>`);
	else if (name === "sun") $$renderer.push(`<!--[9--><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>`);
	else if (name === "moon") $$renderer.push(`<!--[10--><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"></path>`);
	else if (name === "chevron-left") $$renderer.push(`<!--[11--><path d="m15 18-6-6 6-6"></path>`);
	else if (name === "chevron-right") $$renderer.push(`<!--[12--><path d="m9 18 6-6-6-6"></path>`);
	else if (name === "check") $$renderer.push(`<!--[13--><path d="M20 6 9 17l-5-5"></path>`);
	else if (name === "cloud") $$renderer.push(`<!--[14--><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path>`);
	else if (name === "download") $$renderer.push(`<!--[15--><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>`);
	else if (name === "alert") $$renderer.push(`<!--[16--><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>`);
	else if (name === "arrow-up") $$renderer.push(`<!--[17--><path d="m5 12 7-7 7 7M12 19V5"></path>`);
	else if (name === "arrow-down") $$renderer.push(`<!--[18--><path d="m19 12-7 7-7-7M12 5v14"></path>`);
	else if (name === "x") $$renderer.push(`<!--[19--><path d="M18 6 6 18M6 6l12 12"></path>`);
	else if (name === "flame") $$renderer.push(`<!--[20--><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5Z"></path>`);
	else if (name === "user") $$renderer.push(`<!--[21--><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>`);
	else if (name === "log-out") $$renderer.push(`<!--[22--><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line>`);
	else if (name === "camera") $$renderer.push(`<!--[23--><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"></path><circle cx="12" cy="13" r="3"></circle>`);
	else if (name === "copy") $$renderer.push(`<!--[24--><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>`);
	else $$renderer.push("<!--[-1-->");
	$$renderer.push(`<!--]--></svg>`);
}
export { idbGet as _, formatShortDate as a, kgToDisplay as c, getPlatform as d, ACTIVITY_LABELS as f, authState as g, normalizeGoalRate as h, displayToKg as i, todayIso as l, calculateTargetFromTdee as m, appState as n, formatWeight as o, calculateFormulaTdee as p, addDaysIso as r, formatWeightDelta as s, Icon as t, uuid as u, idbPut as v };

//# sourceMappingURL=Icon.js.map