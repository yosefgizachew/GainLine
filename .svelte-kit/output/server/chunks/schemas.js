import { boolean, literal, maxLength, maxValue, minLength, minValue, number, object, optional, pipe, string, union } from "valibot";
// src/lib/validation/schemas.ts
var SexSchema = union([literal("male"), literal("female")]);
var ActivityLevelSchema = union([
	literal("sedentary"),
	literal("light"),
	literal("moderate"),
	literal("very"),
	literal("extra")
]);
var GoalSchema = union([
	literal("lose"),
	literal("maintain"),
	literal("gain")
]);
var UnitsSchema = union([literal("kg"), literal("lb")]);
union([literal("dark"), literal("light")]);
var MealSlotSchema = union([
	literal("breakfast"),
	literal("lunch"),
	literal("dinner"),
	literal("snack")
]);
object({
	sex: SexSchema,
	age: pipe(number(), minValue(13, "Age must be at least 13"), maxValue(120, "Age must be <= 120")),
	height_cm: pipe(number(), minValue(80, "Height seems too low"), maxValue(260, "Height seems too high")),
	weight_kg: pipe(number(), minValue(25, "Weight seems too low"), maxValue(400, "Weight seems too high")),
	activity_level: ActivityLevelSchema,
	goal: GoalSchema,
	target_rate_kg_per_week: pipe(number(), minValue(-1.5), maxValue(1.5)),
	units: UnitsSchema
});
object({
	date: pipe(string(), minLength(10), maxLength(10)),
	weight_kg: pipe(number(), minValue(20, "Weight too low"), maxValue(400, "Weight too high")),
	note: optional(pipe(string(), maxLength(240)))
});
object({
	date: pipe(string(), minLength(10), maxLength(10)),
	meal_slot: MealSlotSchema,
	name: pipe(string(), minLength(1, "Name is required"), maxLength(120)),
	kcal: pipe(number(), minValue(0, "Calories cannot be negative"), maxValue(2e4)),
	protein_g: pipe(number(), minValue(0), maxValue(1e3)),
	carbs_g: pipe(number(), minValue(0), maxValue(2e3)),
	fat_g: pipe(number(), minValue(0), maxValue(1e3)),
	servings: optional(pipe(number(), minValue(.05), maxValue(100)))
});
object({
	name: pipe(string(), minLength(1, "Name is required"), maxLength(120)),
	serving_desc: pipe(string(), minLength(1), maxLength(60)),
	kcal: pipe(number(), minValue(0), maxValue(1e4)),
	protein_g: pipe(number(), minValue(0), maxValue(1e3)),
	carbs_g: pipe(number(), minValue(0), maxValue(2e3)),
	fat_g: pipe(number(), minValue(0), maxValue(1e3)),
	is_favorite: optional(boolean())
});
object({
	email: pipe(string(), minLength(3, "Enter a valid email"), maxLength(200)),
	password: pipe(string(), minLength(6, "Password must be at least 6 characters"), maxLength(128))
});
export {};

//# sourceMappingURL=schemas.js.map