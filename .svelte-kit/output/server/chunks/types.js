// src/lib/exercises/types.ts
var MUSCLE_GROUPS = [
	{
		slug: "chest",
		name: "Chest",
		regions: [
			"upper_chest",
			"mid_chest",
			"lower_chest"
		],
		sortOrder: 1
	},
	{
		slug: "back",
		name: "Back",
		regions: [
			"lats",
			"upper_back",
			"traps",
			"lower_back"
		],
		sortOrder: 2
	},
	{
		slug: "shoulders",
		name: "Shoulders",
		regions: [
			"front_delt",
			"side_delt",
			"rear_delt"
		],
		sortOrder: 3
	},
	{
		slug: "biceps",
		name: "Biceps",
		regions: [
			"long_head",
			"short_head",
			"brachialis"
		],
		sortOrder: 4
	},
	{
		slug: "triceps",
		name: "Triceps",
		regions: [
			"long_head_triceps",
			"lateral_head",
			"medial_head"
		],
		sortOrder: 5
	},
	{
		slug: "forearms",
		name: "Forearms",
		regions: [
			"flexors",
			"extensors",
			"brachioradialis"
		],
		sortOrder: 6
	},
	{
		slug: "quads",
		name: "Quads",
		regions: [
			"overall_quads",
			"vastus_medialis",
			"rectus_femoris"
		],
		sortOrder: 7
	},
	{
		slug: "hamstrings",
		name: "Hamstrings",
		regions: ["hip_hinge", "knee_flexion"],
		sortOrder: 8
	},
	{
		slug: "glutes",
		name: "Glutes",
		regions: ["glute_max", "glute_med"],
		sortOrder: 9
	},
	{
		slug: "calves",
		name: "Calves",
		regions: ["gastrocnemius", "soleus"],
		sortOrder: 10
	},
	{
		slug: "abs",
		name: "Abs / Core",
		regions: ["abs", "obliques"],
		sortOrder: 11
	},
	{
		slug: "adductors",
		name: "Adductors",
		regions: ["inner_thigh"],
		sortOrder: 12
	},
	{
		slug: "abductors",
		name: "Abductors",
		regions: ["outer_hip"],
		sortOrder: 13
	},
	{
		slug: "neck",
		name: "Neck",
		regions: ["flexion", "extension"],
		sortOrder: 14
	}
];
var EQUIPMENT_LABELS = {
	barbell: "Barbell",
	"ez-bar": "EZ-Bar",
	"trap-bar": "Trap Bar",
	dumbbell: "Dumbbell",
	kettlebell: "Kettlebell",
	cable: "Cable",
	"selectorized-machine": "Machine (Pin)",
	"plate-loaded-machine": "Machine (Plate)",
	"smith-machine": "Smith Machine",
	"resistance-band": "Band",
	bodyweight: "Bodyweight",
	trx: "TRX",
	"medicine-ball": "Med Ball",
	bench: "Bench",
	"pull-up-bar": "Pull-up Bar",
	"dip-station": "Dip Station",
	other: "Other"
};
export { MUSCLE_GROUPS as n, EQUIPMENT_LABELS as t };

//# sourceMappingURL=types.js.map