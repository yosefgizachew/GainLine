import { o as derived } from "./server2.js";
import { t as snapshot } from "./clone.js";
import { _ as idbGet, c as kgToDisplay, d as getPlatform, g as authState, l as todayIso, n as appState, r as addDaysIso, u as uuid, v as idbPut } from "./Icon.js";
// src/lib/exercises/catalogPart1.ts
function buildCatalog(seeds) {
	return seeds.map(([slug, name, primary_muscle, secondary_muscles, region_emphasis, equipment, mechanic, force, level, popularity_rank, aliases, instructions, cues, common_mistakes]) => ({
		id: slug,
		slug,
		name,
		primary_muscle,
		secondary_muscles,
		region_emphasis,
		equipment,
		mechanic,
		force,
		level,
		instructions,
		cues,
		common_mistakes,
		aliases,
		popularity_rank,
		is_featured: true,
		source: "curated",
		user_id: null,
		media: []
	}));
}
var CHEST_BACK_SHOULDERS = [
	[
		"barbell-bench-press",
		"Bench Press (Barbell)",
		"chest",
		["shoulders", "triceps"],
		"mid_chest",
		["barbell", "bench"],
		"compound",
		"push",
		"intermediate",
		1,
		[
			"bb bench",
			"bench press",
			"flat barbell bench",
			"bench press (barbell)"
		],
		["Lie flat with eyes under the bar, feet planted firmly, and shoulder blades pinched back and down.", "Unrack with straight arms, lower the bar under control to your lower sternum, then press back up."],
		[
			"Drive feet into the floor",
			"Keep wrists stacked over elbows",
			"Touch lightly without bouncing"
		],
		[
			"Flaring elbows to 90 degrees",
			"Lifting glutes off the bench",
			"Bouncing the bar off the chest"
		]
	],
	[
		"incline-dumbbell-press",
		"Incline Bench Press (Dumbbell)",
		"chest",
		["shoulders", "triceps"],
		"upper_chest",
		["dumbbell", "bench"],
		"compound",
		"push",
		"beginner",
		2,
		[
			"incline db press",
			"incline dumbbell bench",
			"incline bench press (dumbbell)"
		],
		["Set an adjustable bench to 30–45 degrees and kick the dumbbells up to shoulder height.", "Lower with elbows angled roughly 45 degrees until you feel a deep upper-chest stretch, then press up."],
		[
			"Lead with your chest high",
			"Control a 2-second eccentric",
			"Press slightly inward at the top"
		],
		[
			"Setting the bench too upright (>45°)",
			"Cutting depth short",
			"Letting dumbbells drift forward"
		]
	],
	[
		"incline-smith-press",
		"Incline Bench Press (Smith Machine)",
		"chest",
		["shoulders", "triceps"],
		"upper_chest",
		["smith-machine", "bench"],
		"compound",
		"push",
		"beginner",
		3,
		["smith incline press", "incline bench press (smith machine)"],
		["Center an incline bench under the Smith bar so it touches your upper chest just below the collarbone.", "Unhook the safeties, lower to a brief pause near the chest, and press smoothly to lockout."],
		["Pin shoulder blades into the pad", "Keep forearms vertical at the bottom"],
		["Placing the bench too far forward", "Slamming the bar into the stops"]
	],
	[
		"machine-chest-press",
		"Chest Press (Machine)",
		"chest",
		["shoulders", "triceps"],
		"mid_chest",
		["selectorized-machine"],
		"compound",
		"push",
		"beginner",
		4,
		[
			"chest press machine",
			"seated chest press",
			"chest press (machine)"
		],
		["Adjust the seat so the handles align with mid-chest and keep your upper back pressed against the pad.", "Press forward until arms are nearly extended without rolling shoulders forward, then return slowly."],
		["Keep shoulders down away from ears", "Push through the heel of your palm"],
		["Seat set too low", "Rolling shoulders forward at lockout"]
	],
	[
		"cable-fly",
		"Cable Fly",
		"chest",
		["shoulders"],
		"mid_chest",
		["cable"],
		"isolation",
		"push",
		"beginner",
		5,
		[
			"standing cable fly",
			"cable chest fly",
			"cable crossover"
		],
		["Set pulleys near chest height, step forward into a staggered stance, and hold a slight elbow bend.", "Sweep hands together in a wide arc until they meet in front of your sternum, then open under control."],
		["Think of hugging a wide barrel", "Keep the same elbow angle throughout"],
		["Turning the fly into a press", "Using momentum from the torso"]
	],
	[
		"pec-deck-fly",
		"Pec Deck / Machine Fly",
		"chest",
		["shoulders"],
		"mid_chest",
		["selectorized-machine"],
		"isolation",
		"push",
		"beginner",
		6,
		[
			"pec deck",
			"butterfly",
			"chest fly (machine)",
			"machine fly"
		],
		["Adjust the seat so handles or pads align with mid-chest and maintain a gentle arch in your upper back.", "Bring arms together smoothly, squeeze your chest for a beat, and control the stretch back."],
		["Keep chest proud and ribs up", "Stop the stretch before shoulders roll"],
		["Over-stretching the front delt", "Bending elbows more on the way in"]
	],
	[
		"chest-dips",
		"Chest Dip",
		"chest",
		["triceps", "shoulders"],
		"lower_chest",
		["dip-station", "bodyweight"],
		"compound",
		"push",
		"intermediate",
		7,
		[
			"dips",
			"chest dips",
			"parallel bar dip",
			"weighted dip"
		],
		["Grip parallel bars, lean your torso forward 20–30 degrees, and bend knees slightly behind you.", "Lower until upper arms are parallel to the floor or slightly deeper, then press back up."],
		["Maintain a forward torso lean", "Depress shoulder blades at the top"],
		["Shrugging shoulders up", "Flaring elbows excessively"]
	],
	[
		"push-up",
		"Push-Up",
		"chest",
		[
			"triceps",
			"shoulders",
			"abs"
		],
		"mid_chest",
		["bodyweight"],
		"compound",
		"push",
		"beginner",
		8,
		[
			"pushup",
			"push ups",
			"bodyweight push-up"
		],
		["Start in a rigid plank with hands slightly wider than shoulders and glutes/core braced.", "Lower your chest close to the floor with elbows at ~45 degrees, then press cleanly back up."],
		["Keep body in one straight line", "Screw hands gently into the floor"],
		["Hips sagging toward the floor", "Half-repping without chest depth"]
	],
	[
		"low-to-high-cable-fly",
		"Low-to-High Cable Fly",
		"chest",
		["shoulders"],
		"upper_chest",
		["cable"],
		"isolation",
		"push",
		"intermediate",
		9,
		["low cable fly", "incline cable fly"],
		["Set both pulleys to the lowest position, step forward, and keep palms facing up with soft elbows.", "Scoop handles upward and inward to upper-chest height, pause, and lower slowly."],
		["Drive upper arms across your upper chest", "Stay tall without leaning back"],
		["Bending elbows into a bicep curl", "Swinging hips to lift the stack"]
	],
	[
		"pull-up",
		"Pull-Up",
		"back",
		[
			"biceps",
			"forearms",
			"abs"
		],
		"lats",
		["pull-up-bar", "bodyweight"],
		"compound",
		"pull",
		"intermediate",
		10,
		[
			"pullup",
			"pull ups",
			"chin up",
			"wide grip pull up"
		],
		["Hang from a bar slightly wider than shoulder width with an overhand grip and braced core.", "Pull your elbows down toward your hips until your chin clears the bar, then lower to a full hang."],
		["Initiate by depressing shoulder blades", "Drive elbows down, not hands"],
		["Kipping with the legs", "Stopping halfway down"]
	],
	[
		"lat-pulldown",
		"Lat Pulldown (Cable)",
		"back",
		["biceps", "forearms"],
		"lats",
		["cable", "selectorized-machine"],
		"compound",
		"pull",
		"beginner",
		11,
		[
			"lat pull-down",
			"lat pulldown",
			"wide grip lat pulldown"
		],
		["Lock thighs under the pad, grip the bar just outside shoulder width, and lean back slightly.", "Pull the bar to your upper chest while keeping elbows tracking down, then extend fully overhead."],
		["Keep chest lifted toward the bar", "Let shoulders stretch up at the top"],
		["Leaning way back like a row", "Pulling behind the neck"]
	],
	[
		"barbell-row",
		"Bent-Over Row (Barbell)",
		"back",
		[
			"biceps",
			"forearms",
			"hamstrings"
		],
		"upper_back",
		["barbell"],
		"compound",
		"pull",
		"intermediate",
		12,
		[
			"bb row",
			"bent over row",
			"barbell row",
			"pendlay row"
		],
		["Hinge at the hips to roughly 30–45 degrees with a flat back and grip the bar just outside knees.", "Row the bar toward your lower ribs/navel, squeeze your upper back, and lower under control."],
		["Brace abs to lock torso angle", "Pull elbows behind your torso"],
		["Standing upright mid-set", "Rounding the lower back"]
	],
	[
		"seated-cable-row",
		"Seated Cable Row",
		"back",
		["biceps", "forearms"],
		"upper_back",
		["cable"],
		"compound",
		"pull",
		"beginner",
		13,
		[
			"cable row",
			"seated row",
			"seated row (cable)"
		],
		["Sit tall with knees slightly bent, chest up, and hold a neutral-grip handle.", "Pull the handle to your lower sternum, squeeze shoulder blades together, then let them protract forward."],
		["Keep torso upright—no rocking", "Pause briefly at full contraction"],
		["Using lower-back swing to heave weight", "Shrugging traps up"]
	],
	[
		"chest-supported-row",
		"Chest-Supported Row (Machine)",
		"back",
		["biceps", "forearms"],
		"upper_back",
		["plate-loaded-machine", "selectorized-machine"],
		"compound",
		"pull",
		"beginner",
		14,
		[
			"t-bar chest supported row",
			"machine row",
			"iso-lateral row"
		],
		["Adjust the chest pad so your sternum rests firmly at the top edge and grip the handles.", "Pull elbows back past your torso, hold a 1-second squeeze, and lower to a full stretch."],
		["Keep chest glued to the pad", "Reach forward slightly at the bottom"],
		["Lifting chest off the pad", "Cutting the stretch short"]
	],
	[
		"straight-arm-pulldown",
		"Straight-Arm Lat Pulldown",
		"back",
		["triceps", "abs"],
		"lats",
		["cable"],
		"isolation",
		"pull",
		"beginner",
		15,
		[
			"straight arm pulldown",
			"rope lat pullover",
			"cable pullover"
		],
		["Stand a step back from a high pulley with a slight hip hinge and near-straight arms.", "Sweep the bar or rope down in an arc to your thighs using your lats, then raise slowly overhead."],
		["Keep elbows softly locked", "Push hands down and back"],
		["Bending elbows into a tricep pushdown", "Standing too upright"]
	],
	[
		"conventional-deadlift",
		"Deadlift (Barbell)",
		"back",
		[
			"hamstrings",
			"glutes",
			"forearms",
			"quads"
		],
		"lower_back",
		["barbell"],
		"compound",
		"pull",
		"intermediate",
		16,
		[
			"deadlift",
			"barbell deadlift",
			"deadlift (barbell)"
		],
		["Stand with midfoot under the bar, grip just outside shins, pull slack out, and brace your core.", "Push the floor away with your legs until the bar passes knees, then drive hips through to lockout."],
		[
			"Pull slack before lifting",
			"Keep bar dragging close to shins",
			"Lock out with glutes, not hyperextension"
		],
		[
			"Jerking the bar off the floor",
			"Rounding the lumbar spine",
			"Hips shooting up first"
		]
	],
	[
		"band-row",
		"Seated / Standing Band Row",
		"back",
		["biceps"],
		"upper_back",
		["resistance-band"],
		"compound",
		"pull",
		"beginner",
		17,
		["resistance band row", "band pull"],
		["Anchor a band at chest height (or loop around feet seated) and step back until tension is taut.", "Row elbows back alongside your ribs, squeeze shoulder blades, and control the return."],
		["Keep ribs stacked over pelvis", "Slow down the return phase"],
		["Letting the band snap arms forward", "Shrugging shoulders"]
	],
	[
		"overhead-press",
		"Overhead Press (Barbell)",
		"shoulders",
		["triceps", "abs"],
		"front_delt",
		["barbell"],
		"compound",
		"push",
		"intermediate",
		18,
		[
			"ohp",
			"military press",
			"shoulder press (barbell)",
			"standing press"
		],
		["Rest the bar across your front delts just outside shoulder width, squeeze glutes and abs.", "Press straight up while tucking chin slightly, then push head through once the bar clears."],
		["Squeeze glutes to prevent back arch", "Stack bar over midfoot at lockout"],
		["Over-arching the lower back", "Pressing the bar forward"]
	],
	[
		"dumbbell-shoulder-press",
		"Seated Shoulder Press (Dumbbell)",
		"shoulders",
		["triceps"],
		"front_delt",
		["dumbbell", "bench"],
		"compound",
		"push",
		"beginner",
		19,
		[
			"db shoulder press",
			"seated dumbbell press",
			"shoulder press (dumbbell)"
		],
		["Sit on an upright bench, bring dumbbells to ear level with elbows slightly in front of your torso.", "Press smoothly overhead without clanking weights together, then lower to chin/ear height."],
		["Keep elbows ~30° forward of torso", "Control the descent"],
		["Flaring elbows straight out", "Excessive lower-back arch"]
	],
	[
		"lateral-raise",
		"Lateral Raise (Dumbbell)",
		"shoulders",
		[],
		"side_delt",
		["dumbbell"],
		"isolation",
		"push",
		"beginner",
		20,
		[
			"side lateral raise",
			"db lateral raise",
			"lateral raise (dumbbell)"
		],
		["Stand tall holding dumbbells at your sides with a soft elbow bend and slight forward lean.", "Sweep arms out in the scapular plane up to shoulder height, pause, and lower slowly."],
		["Reach out toward the walls, not up", "Keep traps relaxed"],
		["Swinging hips to heave heavy weights", "Shrugging shoulders up"]
	],
	[
		"cable-lateral-raise",
		"Cable Lateral Raise",
		"shoulders",
		[],
		"side_delt",
		["cable"],
		"isolation",
		"push",
		"beginner",
		21,
		["single arm cable lateral raise", "lateral raise (cable)"],
		["Set a pulley to wrist height, stand sideways, and hold the handle across your body or behind your hip.", "Raise your arm out to shoulder height against smooth cable tension, then lower under control."],
		["Lead with the elbow/back of hand", "Keep torso still"],
		["Leaning away excessively", "Letting the weight stack slam"]
	],
	[
		"rear-delt-fly",
		"Reverse Fly / Rear Delt Fly",
		"shoulders",
		["back"],
		"rear_delt",
		["selectorized-machine", "dumbbell"],
		"isolation",
		"pull",
		"beginner",
		22,
		[
			"reverse pec deck",
			"rear delt machine",
			"bent over rear delt fly"
		],
		["Face the pec-deck pad (or hinge over with dumbbells) with arms extended forward and soft elbows.", "Sweep arms wide until in line with your torso, focusing on the back of your shoulders."],
		["Push hands outward in an arc", "Avoid squeezing shoulder blades too hard"],
		["Turning it into a mid-back row", "Using momentum"]
	],
	[
		"face-pull",
		"Face Pull (Cable)",
		"shoulders",
		["back"],
		"rear_delt",
		["cable"],
		"isolation",
		"pull",
		"beginner",
		23,
		["rope face pull", "face pull (cable)"],
		["Set a rope attachment at upper-chest height and grip with thumbs pointing back toward you.", "Pull the rope toward your forehead/ears while externally rotating so knuckles finish behind elbows."],
		["Pull rope apart as it nears your face", "Finish in a double-biceps pose"],
		["Using too much weight and leaning back", "Letting elbows drop below wrists"]
	],
	[
		"band-pull-apart",
		"Band Pull-Apart",
		"shoulders",
		["back"],
		"rear_delt",
		["resistance-band"],
		"isolation",
		"pull",
		"beginner",
		24,
		["pull apart", "resistance band pull apart"],
		["Hold a light band at shoulder height with straight arms and palms down or neutral.", "Pull hands apart until the band touches your upper chest, then return slowly."],
		["Keep shoulders down away from ears", "Smooth tempo both ways"],
		["Hyperextending the lower back", "Bending elbows"]
	],
	[
		"arnold-press",
		"Arnold Press (Dumbbell)",
		"shoulders",
		["triceps"],
		"front_delt",
		["dumbbell", "bench"],
		"compound",
		"push",
		"intermediate",
		25,
		["arnold press (dumbbell)", "rotating shoulder press"],
		["Start with dumbbells in front of your upper chest, palms facing you.", "Rotate palms outward as you press overhead, then reverse the arc smoothly on the way down."],
		["Keep the rotation fluid", "Brace core throughout"],
		["Rushing the bottom rotation", "Flaring ribs"]
	]
];
// src/lib/exercises/catalogPart2.ts
var ARMS_LEGS_CORE = [
	[
		"barbell-curl",
		"Bicep Curl (Barbell)",
		"biceps",
		["forearms"],
		"short_head",
		["barbell", "ez-bar"],
		"isolation",
		"pull",
		"beginner",
		26,
		[
			"bb curl",
			"ez bar curl",
			"bicep curl (barbell)",
			"ez-bar biceps curl"
		],
		["Stand tall with elbows tucked near your ribs and an underhand grip at shoulder width.", "Curl the bar up without swinging your hips, squeeze at the top, and lower to full extension."],
		["Pin elbows to your sides", "Control a 2-second lowering phase"],
		["Rocking torso to swing weight", "Cutting the bottom stretch short"]
	],
	[
		"dumbbell-curl",
		"Bicep Curl (Dumbbell)",
		"biceps",
		["forearms"],
		"short_head",
		["dumbbell"],
		"isolation",
		"pull",
		"beginner",
		27,
		[
			"db curl",
			"alternating dumbbell curl",
			"bicep curl (dumbbell)"
		],
		["Hold dumbbells at your sides with palms forward or neutral, elbows close to torso.", "Curl smoothly while supinating wrists slightly at the top, then lower all the way down."],
		["Keep shoulders back and still", "Full elbow extension at the bottom"],
		["Swinging elbows forward", "Rushing the eccentric"]
	],
	[
		"incline-dumbbell-curl",
		"Incline Curl (Dumbbell)",
		"biceps",
		["forearms"],
		"long_head",
		["dumbbell", "bench"],
		"isolation",
		"pull",
		"intermediate",
		28,
		["incline db curl", "incline bicep curl"],
		["Lie back on a 45–60° incline bench so your arms hang straight down behind your torso.", "Curl without letting elbows drift forward, pause briefly, and lower into a deep stretch."],
		["Keep upper arms perpendicular to the floor", "Emphasize the bottom stretch"],
		["Bringing elbows forward at the top", "Lifting head/back off the bench"]
	],
	[
		"preacher-curl",
		"Preacher Curl (EZ-Bar / Machine)",
		"biceps",
		["forearms"],
		"short_head",
		["ez-bar", "selectorized-machine"],
		"isolation",
		"pull",
		"beginner",
		29,
		[
			"preacher curl (barbell)",
			"preacher curl (machine)",
			"scott curl"
		],
		["Rest the backs of your upper arms firmly against the preacher pad with armpits tucked over the top.", "Curl smoothly up and lower almost to full extension without snapping the elbow joint."],
		["Keep triceps glued to the pad", "Smooth turnaround at the bottom"],
		["Lifting elbows off the pad", "Dropping rapidly into hyperextension"]
	],
	[
		"hammer-curl",
		"Hammer Curl (Dumbbell)",
		"biceps",
		["forearms"],
		"brachialis",
		["dumbbell"],
		"isolation",
		"pull",
		"beginner",
		30,
		["hammer curl (dumbbell)", "neutral grip curl"],
		["Hold dumbbells with palms facing your thighs (neutral grip) throughout the entire rep.", "Curl toward your shoulders with elbows fixed at your sides, then lower under control."],
		["Keep wrists neutral and strong", "Avoid torso sway"],
		["Rotating palms up mid-rep", "Using momentum"]
	],
	[
		"cable-curl",
		"Cable Curl",
		"biceps",
		["forearms"],
		"short_head",
		["cable"],
		"isolation",
		"pull",
		"beginner",
		31,
		["bicep curl (cable)", "straight bar cable curl"],
		["Attach a straight or EZ handle to a low pulley and step back slightly for constant tension.", "Curl toward your shoulders keeping elbows stationary, then lower to full extension."],
		["Maintain steady tension at the bottom", "Keep shoulders down"],
		["Stepping too close so stack rests", "Pulling elbows back"]
	],
	[
		"concentration-curl",
		"Concentration Curl",
		"biceps",
		[],
		"short_head",
		["dumbbell", "bench"],
		"isolation",
		"pull",
		"beginner",
		32,
		["seated concentration curl"],
		["Sit on a bench, brace your working triceps against your inner thigh, and let the arm hang straight.", "Curl the dumbbell toward your chest without moving your upper arm, then lower slowly."],
		["Lock upper arm against inner thigh", "Squeeze hard at the peak"],
		["Using shoulder momentum", "Incomplete extension"]
	],
	[
		"bayesian-cable-curl",
		"Bayesian Cable Curl",
		"biceps",
		["forearms"],
		"long_head",
		["cable"],
		"isolation",
		"pull",
		"intermediate",
		33,
		["behind the back cable curl"],
		["Face away from a low pulley so your working arm is pulled slightly behind your torso.", "Curl forward while keeping your elbow pinned behind your hip, then control the stretch back."],
		["Keep elbow behind the torso line", "Pause in the stretched position"],
		["Letting elbow swing forward", "Twisting torso"]
	],
	[
		"tricep-pushdown",
		"Triceps Pushdown (Cable)",
		"triceps",
		[],
		"lateral_head",
		["cable"],
		"isolation",
		"push",
		"beginner",
		34,
		[
			"triceps pushdown",
			"rope pushdown",
			"cable pushdown",
			"triceps rope pushdown"
		],
		["Stand facing a high pulley with elbows tucked firmly at your sides and a slight torso lean.", "Extend your forearms down until elbows lock cleanly, then let hands rise to chest height."],
		["Pin upper arms to your ribs", "Spread rope ends apart at the bottom"],
		["Letting elbows flare forward and back", "Leaning over the bar to press with bodyweight"]
	],
	[
		"overhead-tricep-extension",
		"Overhead Triceps Extension (Cable / DB)",
		"triceps",
		[],
		"long_head_triceps",
		["cable", "dumbbell"],
		"isolation",
		"push",
		"beginner",
		35,
		[
			"overhead triceps extension",
			"triceps extension (cable)",
			"french press"
		],
		["Hold a rope or dumbbell overhead with elbows pointing forward/upward.", "Lower behind your head for a deep long-head stretch, then extend smoothly overhead."],
		["Keep elbows pointing straight ahead", "Brace abs so lower back stays neutral"],
		["Flaring elbows wide", "Ribcage flaring excessively"]
	],
	[
		"skullcrusher",
		"Skullcrusher (EZ-Bar)",
		"triceps",
		[],
		"long_head_triceps",
		["ez-bar", "bench"],
		"isolation",
		"push",
		"intermediate",
		36,
		[
			"lying triceps extension",
			"skull crusher",
			"ez bar skullcrusher"
		],
		["Lie on a flat bench holding an EZ-bar overhead with upper arms angled slightly back (~15°).", "Bend only at the elbows to lower the bar just behind your crown, then extend smoothly back up."],
		["Keep upper arms angled slightly back for constant tension", "Control the bottom stretch"],
		["Flaring elbows out", "Dropping elbows toward the ribs"]
	],
	[
		"close-grip-bench-press",
		"Close-Grip Bench Press (Barbell)",
		"triceps",
		["chest", "shoulders"],
		"medial_head",
		["barbell", "bench"],
		"compound",
		"push",
		"intermediate",
		37,
		[
			"cgbp",
			"close grip bench",
			"bench press - close grip (barbell)"
		],
		["Lie on a flat bench and grip the bar roughly shoulder width (not touching hands together).", "Lower to your lower chest with elbows tucked close to your sides, then press up powerfully."],
		["Keep wrists straight", "Tuck elbows close to torso"],
		["Gripping too narrow and straining wrists", "Flaring elbows out"]
	],
	[
		"tricep-dip",
		"Triceps Dip (Bench / Station)",
		"triceps",
		["chest", "shoulders"],
		"medial_head",
		["dip-station", "bodyweight"],
		"compound",
		"push",
		"beginner",
		38,
		[
			"bench dip",
			"upright dip",
			"triceps dip"
		],
		["Support yourself on parallel bars with an upright torso and elbows tucked back.", "Lower until upper arms reach parallel, then press cleanly to lockout."],
		["Stay upright to bias triceps", "Keep shoulders depressed"],
		["Shrugging shoulders", "Bouncing out of the bottom"]
	],
	[
		"single-arm-cable-pushdown",
		"Single-Arm Cable Extension",
		"triceps",
		[],
		"lateral_head",
		["cable"],
		"isolation",
		"push",
		"beginner",
		39,
		["one arm tricep pushdown", "crossbody tricep extension"],
		["Grab a bare cable ball or single handle with one hand, elbow pinned beside your hip.", "Extend down and slightly back until full lockout, then return slowly."],
		["Keep shoulder blade down", "Full lockout on every rep"],
		["Rotating torso", "Using too much weight"]
	],
	[
		"katana-tricep-extension",
		"Cross-Body Cable Triceps Extension",
		"triceps",
		[],
		"long_head_triceps",
		["cable"],
		"isolation",
		"push",
		"intermediate",
		40,
		["crossbody cable extension"],
		["Set two pulleys at shoulder height, cross arms to grab opposite cables, elbows bent.", "Extend both arms down and outward in line with the cables, pause, and return smoothly."],
		["Align upper arms with the cable path", "Lock out cleanly"],
		["Rolling shoulders forward", "Rushing the eccentric"]
	],
	[
		"diamond-push-up",
		"Close-Grip / Diamond Push-Up",
		"triceps",
		["chest", "shoulders"],
		"medial_head",
		["bodyweight"],
		"compound",
		"push",
		"intermediate",
		41,
		["diamond pushup", "close push-up"],
		["Form a plank with hands close together under your sternum and elbows tucked near your ribs.", "Lower your chest to your hands, then press straight back up."],
		["Keep elbows tracking back", "Brace core tightly"],
		["Flaring elbows wide", "Sagging hips"]
	],
	[
		"barbell-wrist-curl",
		"Wrist Curl (Barbell / Dumbbell)",
		"forearms",
		[],
		"flexors",
		[
			"barbell",
			"dumbbell",
			"bench"
		],
		"isolation",
		"pull",
		"beginner",
		42,
		["wrist curl", "seated wrist curl"],
		["Rest forearms across your thighs or a bench with palms facing up and wrists hanging off the edge.", "Let the weight roll to your fingertips, then curl fingers and wrists up."],
		["Keep forearms pinned down", "Use full finger-to-wrist range"],
		["Bouncing the weight", "Lifting forearms off the bench"]
	],
	[
		"reverse-wrist-curl",
		"Reverse Wrist Curl",
		"forearms",
		[],
		"extensors",
		[
			"barbell",
			"dumbbell",
			"bench"
		],
		"isolation",
		"pull",
		"beginner",
		43,
		["wrist extension", "reverse dumbbell wrist curl"],
		["Rest forearms on a bench with palms facing down and wrists clear of the edge.", "Extend knuckles upward smoothly, pause, and lower under control."],
		["Use light weight for clean reps", "Keep elbows still"],
		["Using excessive load", "Jerking the wrist"]
	],
	[
		"reverse-barbell-curl",
		"Reverse Curl (EZ-Bar / Barbell)",
		"forearms",
		["biceps"],
		"brachioradialis",
		["ez-bar", "barbell"],
		"isolation",
		"pull",
		"beginner",
		44,
		["reverse curl", "overhand curl"],
		["Grip an EZ-bar or barbell with an overhand (pronated) grip at shoulder width.", "Curl smoothly keeping elbows at your sides and wrists flat, then lower slowly."],
		["Keep knuckles pointing forward/up", "Pin elbows to ribs"],
		["Cocking wrists back", "Swinging torso"]
	],
	[
		"farmers-walk",
		"Farmer's Walk (Dumbbell / Trap Bar)",
		"forearms",
		["back", "abs"],
		"flexors",
		[
			"dumbbell",
			"trap-bar",
			"kettlebell"
		],
		"compound",
		"pull",
		"beginner",
		45,
		["farmers carry", "loaded carry"],
		["Pick up heavy dumbbells or a trap bar, stand tall with shoulders packed down, and brace your core.", "Walk with crisp, steady steps for distance or time without letting weights swing."],
		["Crush the handles", "Keep ribcage stacked over hips"],
		["Shrugging traps up", "Leaning side to side"]
	],
	[
		"dead-hang",
		"Dead Hang (Pull-Up Bar)",
		"forearms",
		["back"],
		"flexors",
		["pull-up-bar", "bodyweight"],
		"isolation",
		"pull",
		"beginner",
		46,
		["bar hang", "grip hang"],
		["Grip a pull-up bar shoulder-width with straight arms and wrap thumbs around the bar.", "Hang calmly for time while keeping shoulders lightly engaged."],
		["Breathe steadily", "Keep grip symmetrical"],
		["Holding breath", "Swinging body"]
	],
	[
		"plate-pinch-hold",
		"Plate Pinch Hold",
		"forearms",
		[],
		"flexors",
		["other"],
		"isolation",
		"pull",
		"beginner",
		47,
		["pinch grip hold"],
		["Pinch two smooth-side-out weight plates together at your side with thumb and fingers.", "Stand tall and hold for time until grip fatigues."],
		["Keep wrist neutral", "Use chalk if needed"],
		["Resting plates against your leg"]
	],
	[
		"cable-wrist-curl",
		"Cable Wrist Curl",
		"forearms",
		[],
		"flexors",
		["cable"],
		"isolation",
		"pull",
		"beginner",
		48,
		["standing cable wrist curl"],
		["Hold a straight handle from a low pulley with palms forward at your thighs.", "Curl wrists upward against steady cable tension and lower slowly."],
		["Keep arms straight at your sides", "Control the eccentric"],
		["Bending elbows"]
	],
	[
		"kettlebell-bottoms-up-hold",
		"Bottoms-Up Kettlebell Carry / Hold",
		"forearms",
		["shoulders", "abs"],
		"brachioradialis",
		["kettlebell"],
		"isolation",
		"push",
		"intermediate",
		49,
		["bottoms up kb hold"],
		["Grip a kettlebell tightly so the bell points straight up toward the ceiling at shoulder height.", "Hold or walk slowly while squeezing the handle to keep the bell balanced."],
		["Crush the handle", "Keep elbow under wrist"],
		["Letting wrist collapse backward"]
	],
	[
		"barbell-back-squat",
		"Squat (Barbell)",
		"quads",
		[
			"glutes",
			"hamstrings",
			"back"
		],
		"overall_quads",
		["barbell"],
		"compound",
		"legs",
		"intermediate",
		50,
		[
			"back squat",
			"squat",
			"barbell squat",
			"squat (barbell)"
		],
		["Set the bar across your upper traps, brace your core, and stand with feet shoulder-width.", "Sit down and slightly back until thighs are at least parallel, then drive up through full feet."],
		["Spread the floor with your feet", "Keep chest and hips rising together"],
		[
			"Knees caving inward",
			"Heels lifting off the floor",
			"Cutting depth high"
		]
	],
	[
		"leg-press",
		"Leg Press (Machine)",
		"quads",
		["glutes", "hamstrings"],
		"overall_quads",
		["plate-loaded-machine", "selectorized-machine"],
		"compound",
		"legs",
		"beginner",
		51,
		[
			"45 degree leg press",
			"leg press",
			"leg press (machine)"
		],
		["Place feet shoulder-width in the lower-middle of the sled and release the safety catches.", "Lower the sled until knees bend deeply without your lower back peeling off the pad, then press up."],
		["Keep lower back and tailbone glued to the seat", "Push through midfoot"],
		["Letting lower back curl off the pad", "Locking knees violently"]
	],
	[
		"hack-squat",
		"Hack Squat (Machine)",
		"quads",
		["glutes"],
		"overall_quads",
		["plate-loaded-machine"],
		"compound",
		"legs",
		"intermediate",
		52,
		["hack squat", "machine hack squat"],
		["Press your upper back and hips firmly against the hack pad with feet low-to-mid on the platform.", "Descend all the way down under control, pause briefly, and drive smoothly up."],
		["Let knees travel cleanly over toes", "Keep heels planted"],
		["Hips lifting off the pad", "Bouncing out of the bottom"]
	],
	[
		"leg-extension",
		"Leg Extension (Machine)",
		"quads",
		[],
		"rectus_femoris",
		["selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		53,
		[
			"leg extension",
			"quad extension",
			"leg extension (machine)"
		],
		["Align the pivot with your knee joint and place the shin pad just above your ankles.", "Extend your legs smoothly to full lockout, squeeze quads for a beat, and lower slowly."],
		["Hold the side handles to stay anchored", "Control the descent"],
		["Swinging hips up", "Stopping shy of full knee extension"]
	],
	[
		"bulgarian-split-squat",
		"Bulgarian Split Squat",
		"quads",
		["glutes", "adductors"],
		"overall_quads",
		[
			"dumbbell",
			"bodyweight",
			"bench"
		],
		"compound",
		"legs",
		"intermediate",
		54,
		["bulgarian split squat (dumbbell)", "rear foot elevated split squat"],
		["Rest the top of your back foot on a bench behind you and stand tall with your front foot planted.", "Lower your back knee toward the floor while keeping your front shin vertical-to-forward, then drive up."],
		["Stay upright to bias quads", "Keep front knee tracking over toes"],
		["Standing on a tightrope (too narrow)", "Pushing off the back foot"]
	],
	[
		"goblet-squat",
		"Goblet Squat (Kettlebell / Dumbbell)",
		"quads",
		["glutes", "abs"],
		"overall_quads",
		["kettlebell", "dumbbell"],
		"compound",
		"legs",
		"beginner",
		55,
		[
			"kettlebell goblet squat",
			"db goblet squat",
			"goblet squat"
		],
		["Hold a kettlebell or dumbbell tight against your sternum with elbows tucked down.", "Squat between your knees to full depth with an upright torso, then stand cleanly up."],
		["Keep elbows inside knees at the bottom", "Brace torso upright"],
		["Letting the weight pull your chest forward", "Heels rising"]
	],
	[
		"front-squat",
		"Front Squat (Barbell)",
		"quads",
		[
			"glutes",
			"back",
			"abs"
		],
		"overall_quads",
		["barbell"],
		"compound",
		"legs",
		"advanced",
		56,
		["barbell front squat"],
		["Rack the bar across your front delts with high elbows and an upright torso.", "Descend deep between your hips and drive elbows upward as you stand."],
		["Drive elbows up out of the hole", "Stay tall"],
		["Dropping elbows forward", "Rounding upper back"]
	],
	[
		"walking-lunge",
		"Walking Lunge (Dumbbell)",
		"quads",
		["glutes", "hamstrings"],
		"overall_quads",
		["dumbbell", "bodyweight"],
		"compound",
		"legs",
		"beginner",
		57,
		["dumbbell lunge", "lunge"],
		["Hold dumbbells at your sides and take a controlled stride forward.", "Drop your back knee gently near the floor, then drive through the front heel into the next step."],
		["Keep torso tall", "Control the knee touch"],
		["Crashing back knee into the floor", "Front knee collapsing inward"]
	],
	[
		"smith-squat",
		"Squat (Smith Machine)",
		"quads",
		["glutes"],
		"overall_quads",
		["smith-machine"],
		"compound",
		"legs",
		"beginner",
		58,
		["smith machine squat"],
		["Position feet slightly in front of the bar so you can sit straight down with an upright torso.", "Squat deep and press smoothly up."],
		["Keep feet slightly forward of the bar path", "Control the bottom"],
		["Feet directly under the bar causing heel lift"]
	],
	[
		"romanian-deadlift",
		"Romanian Deadlift (Barbell)",
		"hamstrings",
		["glutes", "back"],
		"hip_hinge",
		["barbell"],
		"compound",
		"legs",
		"intermediate",
		59,
		[
			"rdl",
			"barbell rdl",
			"romanian deadlift (barbell)"
		],
		["Hold the bar at hip height with soft knees (~15° bend) and shoulder blades packed.", "Push hips straight back while sliding the bar down your thighs/shins until hamstrings feel tight, then drive hips forward."],
		["Shave your legs with the bar", "Stop when hips stop moving back"],
		["Turning it into a squat by bending knees", "Rounding the lower back"]
	],
	[
		"dumbbell-rdl",
		"Romanian Deadlift (Dumbbell)",
		"hamstrings",
		["glutes", "back"],
		"hip_hinge",
		["dumbbell"],
		"compound",
		"legs",
		"beginner",
		60,
		["db rdl", "romanian deadlift (dumbbell)"],
		["Hold dumbbells in front of your thighs with soft knees and a flat back.", "Hinge hips backward until weights reach mid-shin, then squeeze glutes and hamstrings to stand."],
		["Keep dumbbells close to shins", "Neutral neck"],
		["Reaching for the floor with a rounded back"]
	],
	[
		"lying-leg-curl",
		"Lying Leg Curl (Machine)",
		"hamstrings",
		["calves"],
		"knee_flexion",
		["selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		61,
		["prone leg curl", "lying leg curl (machine)"],
		["Lie face down with knees just off the edge of the bench and pad resting on your lower calves.", "Curl heels toward your glutes without lifting your hips, pause, and lower slowly."],
		["Press hips into the pad", "Control the full extension"],
		["Popping hips up off the bench", "Shortening the bottom range"]
	],
	[
		"seated-leg-curl",
		"Seated Leg Curl (Machine)",
		"hamstrings",
		["calves"],
		"knee_flexion",
		["selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		62,
		["seated leg curl (machine)", "leg curl"],
		["Lock the thigh pad firmly down, align knees with the pivot, and sit upright.", "Pull your heels smoothly under the seat, squeeze, and control the return to straight legs."],
		["Lock the lap pad tight", "Full extension between reps"],
		["Slouching forward", "Using momentum"]
	],
	[
		"kettlebell-swing",
		"Kettlebell Swing",
		"hamstrings",
		[
			"glutes",
			"back",
			"abs"
		],
		"hip_hinge",
		["kettlebell"],
		"compound",
		"legs",
		"intermediate",
		63,
		["kb swing", "russian kettlebell swing"],
		["Hike the kettlebell between your legs with a crisp hip hinge and flat back.", "Snap hips forward to float the bell to chest height, then let it fall back into the hinge."],
		["Power comes from the hips, not arms", "Wait until wrists touch thighs before hinging"],
		["Squatting instead of hinging", "Lifting the bell with shoulders"]
	],
	[
		"good-morning",
		"Good Morning (Barbell)",
		"hamstrings",
		["glutes", "back"],
		"hip_hinge",
		["barbell"],
		"compound",
		"legs",
		"intermediate",
		64,
		["barbell good morning"],
		["Rest the bar across your upper back as in a low-bar squat with soft knees.", "Push hips back until torso approaches parallel to the floor, then drive hips through."],
		["Brace core before every rep", "Keep shins vertical"],
		["Rounding the spine", "Going too heavy too soon"]
	],
	[
		"nordic-hamstring-curl",
		"Nordic Hamstring Curl",
		"hamstrings",
		[],
		"knee_flexion",
		["bodyweight"],
		"isolation",
		"legs",
		"advanced",
		65,
		["nordic curl"],
		["Anchor your ankles securely with hips extended straight.", "Lower your torso as slowly as possible toward the floor, catch lightly with hands, and pull back up."],
		["Keep hips straight—don’t fold at the waist"],
		["Bending at the hips"]
	],
	[
		"single-leg-rdl",
		"Single-Leg RDL (Dumbbell / Kettlebell)",
		"hamstrings",
		["glutes", "abs"],
		"hip_hinge",
		["dumbbell", "kettlebell"],
		"compound",
		"legs",
		"intermediate",
		66,
		["single leg rdl", "1-leg rdl"],
		["Balance on one slightly bent leg while holding a weight in the opposite hand.", "Hinge forward as your free leg extends straight behind you, then drive your hip forward to stand."],
		["Keep hips square to the floor", "Move as one rigid seesaw"],
		["Opening the back hip out to the side"]
	],
	[
		"barbell-hip-thrust",
		"Hip Thrust (Barbell)",
		"glutes",
		["hamstrings", "quads"],
		"glute_max",
		["barbell", "bench"],
		"compound",
		"legs",
		"beginner",
		67,
		[
			"hip thrust",
			"barbell hip thrust",
			"hip thrust (barbell)"
		],
		["Rest your shoulder blades against a bench with a padded barbell across your hip crease and shins vertical at the top.", "Drive through your heels to lock out hips into a posterior pelvic tilt, squeeze, and lower under control."],
		["Tuck chin slightly toward chest", "Squeeze glutes, not lower back"],
		["Feet too close or too far", "Hyperextending the lumbar spine"]
	],
	[
		"glute-bridge",
		"Glute Bridge (Bodyweight / Barbell)",
		"glutes",
		["hamstrings"],
		"glute_max",
		["bodyweight", "barbell"],
		"compound",
		"legs",
		"beginner",
		68,
		["glute bridge", "barbell glute bridge"],
		["Lie flat on the floor with knees bent and heels planted near your glutes.", "Drive hips upward until thighs and torso form a straight line, pause, and lower slowly."],
		["Push through heels", "Keep ribs down"],
		["Over-arching lower back at top"]
	],
	[
		"cable-glute-kickback",
		"Cable Glute Kickback",
		"glutes",
		["hamstrings"],
		"glute_max",
		["cable"],
		"isolation",
		"legs",
		"beginner",
		69,
		["glute kickback (cable)", "cable kickback"],
		["Attach an ankle cuff to a low pulley, lean slightly forward holding the frame, and keep core tight.", "Sweep your leg back and slightly outward using your glute without twisting your lower back."],
		["Move only at the hip joint", "Pause at peak squeeze"],
		["Swinging the lower back to kick higher"]
	],
	[
		"kas-glute-bridge",
		"Kas Glute Bridge (Smith / Barbell)",
		"glutes",
		["hamstrings"],
		"glute_max",
		[
			"smith-machine",
			"barbell",
			"bench"
		],
		"isolation",
		"legs",
		"intermediate",
		70,
		["kas bridge"],
		["Set up as a hip thrust, then perform smooth, controlled top-half pulses staying in constant glute tension.", "Pause 1 second at lockout on every rep."],
		["Zero lower-back movement", "Controlled tempo"],
		["Dropping all the way down like a full thrust"]
	],
	[
		"step-up",
		"Weighted Step-Up (Dumbbell)",
		"glutes",
		["quads"],
		"glute_max",
		["dumbbell", "bench"],
		"compound",
		"legs",
		"beginner",
		71,
		["dumbbell step up", "box step up"],
		["Place one foot flat on a knee-high box or bench and lean torso slightly forward.", "Drive through the elevated heel without pushing off your back foot, then lower slowly."],
		["Control the negative down", "Keep knee aligned with toes"],
		["Springing off the bottom foot"]
	],
	[
		"cable-pull-through",
		"Cable Pull-Through",
		"glutes",
		["hamstrings"],
		"glute_max",
		["cable"],
		"compound",
		"legs",
		"beginner",
		72,
		["pull through"],
		["Face away from a low pulley holding a rope between your legs and step forward into tension.", "Hinge hips back cleanly, then snap hips forward to squeeze glutes at lockout."],
		["Keep arms relaxed as ropes", "Hinge deep"],
		["Pulling with your arms"]
	],
	[
		"sumo-deadlift",
		"Sumo Deadlift (Barbell)",
		"glutes",
		[
			"quads",
			"adductors",
			"hamstrings",
			"back"
		],
		"glute_max",
		["barbell"],
		"compound",
		"legs",
		"intermediate",
		73,
		["sumo deadlift (barbell)"],
		["Take a wide stance with toes angled out 30–45°, grip inside your knees, and wedge hips close to the bar.", "Push knees out and drive the floor apart to stand tall."],
		["Wedge hips in before pulling", "Keep chest proud"],
		["Hips rising before the bar moves"]
	],
	[
		"turkish-get-up",
		"Turkish Get-Up (Kettlebell)",
		"glutes",
		[
			"shoulders",
			"abs",
			"quads"
		],
		"glute_max",
		["kettlebell"],
		"compound",
		"legs",
		"advanced",
		74,
		["tgu", "kettlebell turkish get up"],
		["Press a kettlebell overhead from the floor, roll onto your opposite elbow, bridge hips, sweep leg into a lunge, and stand.", "Reverse every step under full control back to the floor."],
		["Keep eyes on the bell until standing", "Lock the overhead arm"],
		["Rushing transitions", "Collapsing the overhead shoulder"]
	],
	[
		"standing-calf-raise",
		"Standing Calf Raise",
		"calves",
		[],
		"gastrocnemius",
		["selectorized-machine", "smith-machine"],
		"isolation",
		"legs",
		"beginner",
		75,
		["calf raise (machine)", "standing calf raise (machine)"],
		["Stand with the balls of your feet on the block and knees straight (not hyperextended).", "Lower heels into a 2-second deep stretch, pause, then drive up high onto your big toes."],
		["Pause at the bottom stretch—don’t bounce", "Full range every rep"],
		["Bouncing off the Achilles tendon", "Bending knees"]
	],
	[
		"seated-calf-raise",
		"Seated Calf Raise",
		"calves",
		[],
		"soleus",
		["plate-loaded-machine", "selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		76,
		["seated calf raise (machine)"],
		["Sit with knees bent at 90° under the thigh pad and balls of feet on the edge.", "Lower heels fully, pause 1–2 seconds, and press high onto your toes."],
		["Control the bottom pause", "Push evenly through toes"],
		["Bouncing fast half-reps"]
	],
	[
		"leg-press-calf-raise",
		"Calf Press on Leg Press",
		"calves",
		[],
		"gastrocnemius",
		["plate-loaded-machine"],
		"isolation",
		"legs",
		"beginner",
		77,
		["calf extension on leg press"],
		["Place only the balls of your feet on the bottom edge of a leg-press sled with near-straight knees.", "Flex ankles deeply toward you, pause, and press away."],
		["Keep safety stops engaged", "Pause at full stretch"],
		["Feet slipping off edge"]
	],
	[
		"single-leg-calf-raise",
		"Single-Leg Calf Raise (Dumbbell)",
		"calves",
		[],
		"gastrocnemius",
		["dumbbell", "bodyweight"],
		"isolation",
		"legs",
		"beginner",
		78,
		["one leg calf raise"],
		["Hold a dumbbell in one hand and balance on one foot on a step.", "Lower heel below the step, pause, and rise all the way up."],
		["Use free hand lightly for balance", "Pause at bottom"],
		["Rushing reps"]
	],
	[
		"donkey-calf-raise",
		"Donkey Calf Raise",
		"calves",
		[],
		"gastrocnemius",
		["selectorized-machine", "bodyweight"],
		"isolation",
		"legs",
		"intermediate",
		79,
		["bent over calf raise"],
		["Hinge at the hips with straight legs and balls of feet on a block.", "Sink heels deep into a stretch, pause, and drive up."],
		["Keep hips hinged for maximum gastrocnemius stretch"],
		["Bending knees"]
	],
	[
		"smith-calf-raise",
		"Calf Raise (Smith Machine)",
		"calves",
		[],
		"gastrocnemius",
		["smith-machine"],
		"isolation",
		"legs",
		"beginner",
		80,
		["smith machine calf raise"],
		["Place a low block under the Smith bar and stand with balls of feet on the edge.", "Lower heels slowly, pause, and press up."],
		["Keep core braced", "No bouncing"],
		["Short range of motion"]
	],
	[
		"tibialis-raise",
		"Tibialis Raise",
		"calves",
		[],
		"soleus",
		["bodyweight"],
		"isolation",
		"legs",
		"beginner",
		81,
		["wall tibialis raise", "toe raise"],
		["Lean your back against a wall with heels 30–40 cm forward and straight legs.", "Pull toes as high toward your shins as possible, pause, and lower smoothly."],
		["Keep knees locked straight", "Pull toes high"],
		["Bending knees"]
	],
	[
		"band-calf-press",
		"Seated Band Calf Press",
		"calves",
		[],
		"gastrocnemius",
		["resistance-band"],
		"isolation",
		"legs",
		"beginner",
		82,
		["resistance band calf raise"],
		["Sit with legs extended, loop a heavy band around the ball of one foot, and hold ends tight.", "Point toes forward against band tension, pause, and flex back toward shin."],
		["Keep knee straight", "Full ankle flexion"],
		["Bending knee"]
	],
	[
		"cable-crunch",
		"Cable Crunch",
		"abs",
		[],
		"abs",
		["cable"],
		"isolation",
		"core",
		"beginner",
		83,
		["kneeling cable crunch", "cable crunch (cable)"],
		["Kneel below a high rope pulley, hold the rope beside your temples, and lock hips still.", "Curl your ribcage down toward your pelvis—not hinging at the hips—then uncurl slowly."],
		["Round your spine like rolling a carpet", "Keep hips stationary"],
		["Sitting back toward heels (hip flexion)"]
	],
	[
		"hanging-leg-raise",
		"Hanging Leg Raise",
		"abs",
		["forearms"],
		"abs",
		["pull-up-bar", "bodyweight"],
		"isolation",
		"core",
		"intermediate",
		84,
		["hanging knee raise", "toes to bar"],
		["Hang from a bar with straight arms and stop any body swing.", "Curl your pelvis upward to raise knees or straight legs, then lower slowly without swinging."],
		["Tuck pelvis up at the top", "Control the descent"],
		["Swinging with momentum", "Stopping before pelvis curls"]
	],
	[
		"plank",
		"Plank",
		"abs",
		["shoulders", "glutes"],
		"abs",
		["bodyweight"],
		"isolation",
		"core",
		"beginner",
		85,
		["front plank", "forearm plank"],
		["Support yourself on forearms and toes with body in one straight line.", "Squeeze glutes and brace abs as if preparing for a light punch; hold for time."],
		["Tuck pelvis slightly", "Press forearms into the floor"],
		["Lower back sagging", "Hips piked too high"]
	],
	[
		"ab-wheel-rollout",
		"Ab Wheel Rollout",
		"abs",
		["back", "shoulders"],
		"abs",
		["other", "bodyweight"],
		"isolation",
		"core",
		"intermediate",
		86,
		["ab rollout", "wheel rollout"],
		["Kneel holding an ab wheel under your shoulders with glutes and abs braced.", "Roll forward as far as you can without your lower back sagging, then pull back with your abs."],
		["Keep ribs tucked down", "Maintain posterior pelvic tilt"],
		["Arching lower back at full extension"]
	],
	[
		"decline-crunch",
		"Decline Bench Crunch / Sit-Up",
		"abs",
		[],
		"abs",
		["bench", "bodyweight"],
		"isolation",
		"core",
		"beginner",
		87,
		["decline sit up", "weighted crunch"],
		["Hook feet under a decline bench pad and cross arms or hold a plate at your chest.", "Curl torso up smoothly with controlled spinal flexion, then lower slowly."],
		["Control the lowering phase", "Keep chin tucked"],
		["Yanking on your neck"]
	],
	[
		"pallof-press",
		"Pallof Press (Cable / Band)",
		"abs",
		["shoulders"],
		"obliques",
		["cable", "resistance-band"],
		"isolation",
		"core",
		"beginner",
		88,
		["anti rotation press"],
		["Stand sideways to a chest-height cable or band, hold the handle at your sternum.", "Press straight forward and hold 2 seconds without letting your torso rotate toward the anchor."],
		["Stay square to the front", "Brace obliques"],
		["Twisting shoulders toward the cable"]
	],
	[
		"russian-twist",
		"Russian Twist",
		"abs",
		[],
		"obliques",
		[
			"medicine-ball",
			"dumbbell",
			"bodyweight"
		],
		"isolation",
		"core",
		"beginner",
		89,
		["weighted russian twist"],
		["Sit in a V-sit with torso leaned back ~45° and core braced.", "Rotate your ribcage smoothly side to side without swinging just your arms."],
		["Rotate through the ribcage", "Keep chest tall"],
		["Moving only hands while torso stays still"]
	],
	[
		"cable-woodchopper",
		"Cable Woodchopper",
		"abs",
		["shoulders"],
		"obliques",
		["cable"],
		"isolation",
		"core",
		"intermediate",
		90,
		["woodchop", "high to low woodchopper"],
		["Stand sideways to a high pulley, grip with both hands, and step out.", "Pull diagonally across your body pivoting your back foot slightly, then return under control."],
		["Keep arms fairly straight", "Drive rotation from core"],
		["Bending elbows like a tricep press"]
	],
	[
		"hip-adduction-machine",
		"Hip Adduction (Machine)",
		"adductors",
		[],
		"inner_thigh",
		["selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		91,
		[
			"adductor machine",
			"inner thigh machine",
			"seated hip adduction"
		],
		["Sit upright with inner knees/thighs against the pads and select a comfortable starting width.", "Squeeze legs smoothly together, pause 1 second, and control the stretch back out."],
		["Keep hips planted against the backrest", "Slow the return"],
		["Slamming the weight stack"]
	],
	[
		"copenhagen-plank",
		"Copenhagen Adductor Plank",
		"adductors",
		["abs"],
		"inner_thigh",
		["bench", "bodyweight"],
		"isolation",
		"legs",
		"intermediate",
		92,
		["copenhagen adduction"],
		["Lie in a side plank with your top inner ankle or knee resting on a bench.", "Lift hips into a straight line and hold or lower/raise smoothly."],
		["Keep body stacked vertically", "Start with knee on bench if needed"],
		["Hips rotating forward"]
	],
	[
		"sumo-squat",
		"Sumo Goblet Squat",
		"adductors",
		["quads", "glutes"],
		"inner_thigh",
		["kettlebell", "dumbbell"],
		"compound",
		"legs",
		"beginner",
		93,
		["plie squat", "wide stance goblet squat"],
		["Take a wide stance with toes angled out 45° holding a kettlebell or dumbbell.", "Sit straight down pushing knees out over toes, then drive up squeezing inner thighs and glutes."],
		["Keep torso upright", "Push knees wide"],
		["Knees collapsing inward"]
	],
	[
		"cable-hip-adduction",
		"Standing Cable Hip Adduction",
		"adductors",
		[],
		"inner_thigh",
		["cable"],
		"isolation",
		"legs",
		"beginner",
		94,
		["cable inner thigh pull"],
		["Attach an ankle cuff to a low pulley on your inside leg and stand sideways.", "Sweep the cuffed leg smoothly across in front of your standing leg, then control back out."],
		["Stay tall holding the frame", "Move only at the hip"],
		["Twisting hips"]
	],
	[
		"cossack-squat",
		"Cossack Squat",
		"adductors",
		["quads", "glutes"],
		"inner_thigh",
		["bodyweight", "kettlebell"],
		"compound",
		"legs",
		"intermediate",
		95,
		["side lunge squat"],
		["Stand very wide, shift weight onto one leg and squat deep while keeping the other leg straight.", "Drive back to center and alternate sides."],
		["Keep planted heel flat", "Point straight-leg toes up"],
		["Rounding lower back"]
	],
	[
		"side-lying-adduction",
		"Side-Lying Leg Raise (Adduction)",
		"adductors",
		[],
		"inner_thigh",
		["bodyweight"],
		"isolation",
		"legs",
		"beginner",
		96,
		["inner thigh lift"],
		["Lie on your side with your top leg crossed in front and bottom leg straight.", "Lift the straight bottom leg smoothly upward, pause, and lower slowly."],
		["Keep toes pointing forward", "Avoid rolling hips"],
		["Swinging the leg"]
	],
	[
		"band-hip-adduction",
		"Band Hip Adduction",
		"adductors",
		[],
		"inner_thigh",
		["resistance-band"],
		"isolation",
		"legs",
		"beginner",
		97,
		["resistance band adduction"],
		["Anchor a band low, loop around your ankle, and stand sideways.", "Pull your leg smoothly across your midline and control the return."],
		["Keep standing leg steady", "Smooth tempo"],
		["Leaning sideways"]
	],
	[
		"wide-leg-press",
		"Wide-Stance Leg Press",
		"adductors",
		["quads", "glutes"],
		"inner_thigh",
		["plate-loaded-machine"],
		"compound",
		"legs",
		"beginner",
		98,
		["sumo leg press"],
		["Place feet wide and high on the leg-press sled with toes turned out.", "Lower deep pushing knees out, then press cleanly up."],
		["Keep tailbone on the pad"],
		["Knees caving inward"]
	],
	[
		"hip-abduction-machine",
		"Hip Abduction (Machine)",
		"abductors",
		["glutes"],
		"outer_hip",
		["selectorized-machine"],
		"isolation",
		"legs",
		"beginner",
		99,
		[
			"abductor machine",
			"seated hip abduction",
			"outer thigh machine"
		],
		["Sit with outer knees against the pads and spine neutral.", "Press knees outward smoothly, pause 1 second at full width, and return under control."],
		["Drive through the outer knees", "Pause at peak contraction"],
		["Bouncing the stack"]
	],
	[
		"cable-hip-abduction",
		"Standing Cable Hip Abduction",
		"abductors",
		["glutes"],
		"outer_hip",
		["cable"],
		"isolation",
		"legs",
		"beginner",
		100,
		["cable lateral leg raise"],
		["Attach an ankle cuff to a low pulley on your far leg and stand sideways holding the frame.", "Sweep the leg smoothly out to the side without leaning your torso, then lower slowly."],
		["Keep toes pointed slightly inward/neutral", "Stay upright"],
		["Hiking the hip up"]
	],
	[
		"banded-lateral-walk",
		"Banded Lateral Monster Walk",
		"abductors",
		["glutes"],
		"outer_hip",
		["resistance-band"],
		"isolation",
		"legs",
		"beginner",
		101,
		["monster walk", "mini band walk"],
		["Loop a mini band above knees or around ankles and drop into a quarter-squat.", "Step sideways keeping constant tension on the band without letting knees cave in."],
		["Lead with the knee/heel", "Stay low in the quarter squat"],
		["Dragging the trailing foot together"]
	],
	[
		"side-lying-hip-abduction",
		"Side-Lying Hip Abduction",
		"abductors",
		["glutes"],
		"outer_hip",
		["bodyweight"],
		"isolation",
		"legs",
		"beginner",
		102,
		["side leg raise"],
		["Lie on your side with hips stacked vertically and top leg straight.", "Raise your top leg ~45° slightly behind your midline, pause, and lower slowly."],
		["Keep hips stacked—don’t roll back"],
		["Swinging leg forward"]
	],
	[
		"clamshell",
		"Banded Clamshell",
		"abductors",
		["glutes"],
		"outer_hip",
		["resistance-band", "bodyweight"],
		"isolation",
		"legs",
		"beginner",
		103,
		["clamshells"],
		["Lie on your side with knees bent 45° and a mini band above your knees.", "Keep feet touching and rotate your top knee upward without rolling your pelvis back."],
		["Keep pelvis locked forward", "Pause at the top"],
		["Rolling hips backward"]
	],
	[
		"curtsy-lunge",
		"Curtsy Lunge (Dumbbell)",
		"abductors",
		["glutes", "quads"],
		"outer_hip",
		["dumbbell", "bodyweight"],
		"compound",
		"legs",
		"intermediate",
		104,
		["curtsy squat"],
		["Stand tall and step one leg diagonally behind the other into a controlled lunge.", "Drive through the front heel to return to standing."],
		["Keep front knee tracking over toes", "Square hips forward"],
		["Twisting the front knee"]
	],
	[
		"band-seated-abduction",
		"Seated Band Hip Abduction",
		"abductors",
		["glutes"],
		"outer_hip",
		["resistance-band", "bench"],
		"isolation",
		"legs",
		"beginner",
		105,
		["seated band abduction"],
		["Sit on a bench with a heavy mini band just below or above your knees.", "Drive knees outward against the band, hold 1 second, and return smoothly."],
		["Keep feet flat on floor", "Control the inward phase"],
		["Rushing reps"]
	],
	[
		"fire-hydrant",
		"Fire Hydrant (Bodyweight / Band)",
		"abductors",
		["glutes"],
		"outer_hip",
		["bodyweight", "resistance-band"],
		"isolation",
		"legs",
		"beginner",
		106,
		["quadruped hip abduction"],
		["Start on hands and knees with core braced and spine neutral.", "Lift one bent knee out to the side to hip height, pause, and lower slowly."],
		["Avoid twisting your lower back", "Keep weight even on both hands"],
		["Leaning torso away"]
	],
	[
		"neck-flexion-plate",
		"Neck Flexion (Plate / Bodyweight)",
		"neck",
		[],
		"flexion",
		[
			"other",
			"bench",
			"bodyweight"
		],
		"isolation",
		"core",
		"beginner",
		107,
		["lying neck curl", "plate neck flexion"],
		["Lie supine on a bench with your head clear of the edge (optionally holding a light padded plate on your forehead).", "Tuck chin toward your upper chest smoothly, pause, and lower under full control."],
		["Start with bodyweight or very light weight", "Smooth, slow tempo"],
		["Jerking the head", "Using heavy load too early"]
	],
	[
		"neck-extension-harness",
		"Neck Extension (Harness / Plate)",
		"neck",
		["back"],
		"extension",
		["other", "bench"],
		"isolation",
		"pull",
		"intermediate",
		108,
		["neck harness extension", "prone neck extension"],
		["Sit hinged forward or lie prone on a bench with a light plate or neck harness.", "Extend your head smoothly upward to neutral/slightly above, pause, and lower slowly."],
		["Control every inch", "Avoid hyperextending"],
		["Swinging torso"]
	],
	[
		"lateral-neck-flexion",
		"Lateral Neck Flexion",
		"neck",
		[],
		"flexion",
		["bodyweight", "other"],
		"isolation",
		"core",
		"beginner",
		109,
		["side neck raise"],
		["Lie on your side on a bench with your head clear of the edge.", "Raise your ear smoothly toward your top shoulder, pause, and lower under control."],
		["Keep shoulders still", "Use light resistance"],
		["Rotating chin"]
	],
	[
		"band-neck-isometric-flexion",
		"Band Neck Isometric Hold (Front)",
		"neck",
		[],
		"flexion",
		["resistance-band"],
		"isolation",
		"core",
		"beginner",
		110,
		["isometric neck flexion"],
		["Anchor a light band behind you, loop around your forehead with a towel pad, and step forward.", "Hold your head tall and neutral against gentle tension for 20–30 seconds."],
		["Keep chin level", "Breathe calmly"],
		["Using excessive band tension"]
	],
	[
		"band-neck-isometric-extension",
		"Band Neck Isometric Hold (Back)",
		"neck",
		["back"],
		"extension",
		["resistance-band"],
		"isolation",
		"pull",
		"beginner",
		111,
		["isometric neck extension"],
		["Face a light band anchor, loop around the back of your head, and step back.", "Hold a tall neutral neck posture for 20–30 seconds."],
		["Pack chin slightly", "Stay tall"],
		["Protracting chin forward"]
	],
	[
		"neck-bridge-isometric",
		"Wall Neck Isometric Press",
		"neck",
		[],
		"extension",
		["bodyweight"],
		"isolation",
		"pull",
		"beginner",
		112,
		["wall neck press"],
		["Stand with the back of your head resting against a padded wall, feet slightly forward.", "Press gently into the wall with neutral alignment and hold for 15–30 seconds."],
		["Keep spine long", "Moderate pressure only"],
		["Over-arching lower back"]
	],
	[
		"barbell-shrug",
		"Shrug (Barbell / Dumbbell)",
		"neck",
		["back"],
		"extension",
		["barbell", "dumbbell"],
		"isolation",
		"pull",
		"beginner",
		113,
		[
			"barbell shrug",
			"dumbbell shrug",
			"shrug (barbell)"
		],
		["Hold a barbell or dumbbells at your sides with straight arms and core braced.", "Elevate shoulders straight up toward your ears, pause 1 second at the top, and lower fully."],
		["Lift straight up—don’t roll shoulders", "Pause at the top"],
		["Rolling shoulders in circles", "Bending elbows"]
	],
	[
		"rack-pull-shrug",
		"Cable Shrug",
		"neck",
		["back"],
		"extension",
		["cable"],
		"isolation",
		"pull",
		"beginner",
		114,
		["cable shrug"],
		["Hold a straight bar from a low pulley with straight arms.", "Shrug shoulders up and slightly back, hold, and lower to a full stretch."],
		["Keep arms straight", "Control the stretch"],
		["Bending elbows"]
	]
];
// src/lib/exercises/catalog.ts
var BUILTIN_EXERCISES = buildCatalog([...CHEST_BACK_SHOULDERS, ...ARMS_LEGS_CORE]);
function normalizeExerciseQuery(s) {
	return s.toLowerCase().replace(/[()[\]-]/g, " ").replace(/\s+/g, " ").trim();
}
function filterExercises(catalog, opts) {
	const q = normalizeExerciseQuery(opts.search ?? "");
	const favSet = new Set(opts.favoriteIds ?? []);
	const myEqSet = opts.myEquipment && opts.myEquipment.length > 0 ? new Set(opts.myEquipment) : null;
	return catalog.filter((ex) => {
		if (ex.user_id !== null && ex.user_id !== opts.userId) return false;
		if (opts.muscle && opts.muscle !== "all" && ex.primary_muscle !== opts.muscle) return false;
		if (opts.region && opts.region !== "all" && ex.region_emphasis !== opts.region) return false;
		if (opts.equipment && opts.equipment !== "all" && !ex.equipment.includes(opts.equipment)) return false;
		if (myEqSet && !ex.equipment.some((eq) => myEqSet.has(eq))) return false;
		if (opts.favoritesOnly && !favSet.has(ex.id)) return false;
		if (q) {
			if (![
				ex.name,
				ex.region_emphasis,
				...ex.aliases,
				...ex.equipment
			].map(normalizeExerciseQuery).join(" ").includes(q)) return false;
		}
		return true;
	}).sort((a, b) => {
		if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
		return a.popularity_rank - b.popularity_rank || a.name.localeCompare(b.name);
	});
}
function findSubstitutes(exercise, catalog, limit = 4) {
	return catalog.filter((c) => c.id !== exercise.id && c.primary_muscle === exercise.primary_muscle && c.region_emphasis === exercise.region_emphasis && c.equipment.some((eq) => !exercise.equipment.includes(eq))).sort((a, b) => a.popularity_rank - b.popularity_rank).slice(0, limit);
}
// src/lib/lifting/pr.ts
var REP_BENCHMARKS = [
	1,
	3,
	5,
	8,
	10,
	12
];
/**
* Epley estimated 1RM formula. Returns weight directly for 1-rep sets.
*/
function estimate1RmEpley(weightKg, reps) {
	if (weightKg <= 0 || reps <= 0) return 0;
	if (reps === 1) return Number(weightKg.toFixed(2));
	return Number((weightKg * (1 + reps / 30)).toFixed(2));
}
function formatRecordValue(kg, units, decimals = 1) {
	if (kg === null || !Number.isFinite(kg) || kg <= 0) return "-";
	return `${kgToDisplay(kg, units).toFixed(decimals)} ${units}`;
}
function computeExerciseRecords(sets) {
	const working = sets.filter((s) => !s.deleted_at && s.set_type !== "warm-up" && s.weight_kg > 0 && s.reps > 0);
	const bestByRepsKg = {
		1: null,
		3: null,
		5: null,
		8: null,
		10: null,
		12: null
	};
	if (working.length === 0) return {
		heaviestWeightKg: null,
		bestE1rmKg: null,
		bestSetVolumeKg: null,
		bestByRepsKg
	};
	let heaviestWeightKg = 0;
	let bestE1rmKg = 0;
	let bestSetVolumeKg = 0;
	for (const s of working) {
		if (s.weight_kg > heaviestWeightKg) heaviestWeightKg = s.weight_kg;
		const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
		if (e1rm > bestE1rmKg) bestE1rmKg = e1rm;
		const vol = s.weight_kg * s.reps;
		if (vol > bestSetVolumeKg) bestSetVolumeKg = vol;
		for (const targetRep of REP_BENCHMARKS) if (s.reps >= targetRep) {
			const prev = bestByRepsKg[targetRep];
			if (prev === null || s.weight_kg > prev) bestByRepsKg[targetRep] = Number(s.weight_kg.toFixed(2));
		}
	}
	return {
		heaviestWeightKg: Number(heaviestWeightKg.toFixed(2)),
		bestE1rmKg: Number(bestE1rmKg.toFixed(2)),
		bestSetVolumeKg: Number(bestSetVolumeKg.toFixed(2)),
		bestByRepsKg
	};
}
/**
* Groups sets by workout in chronological order, computes session metrics,
* and marks sets that achieved a strict new all-time PR (heaviest weight or e1RM).
* Ties do NOT re-trigger a new PR badge.
*/
function summarizeExerciseSessions(sets) {
	const active = sets.filter((s) => !s.deleted_at).sort((a, b) => {
		const ta = a.completed_at ?? a.updated_at;
		const tb = b.completed_at ?? b.updated_at;
		return ta.localeCompare(tb) || a.set_number - b.set_number;
	});
	const byWorkout = /* @__PURE__ */ new Map();
	for (const s of active) {
		const arr = byWorkout.get(s.workout_id);
		if (arr) arr.push(s);
		else byWorkout.set(s.workout_id, [s]);
	}
	let runningMaxWeight = 0;
	let runningMaxE1rm = 0;
	const sessions = [];
	for (const [workoutId, wSets] of byWorkout.entries()) {
		const dateIso = (wSets[0].completed_at ?? wSets[0].updated_at).slice(0, 10);
		let heaviestWeightKg = 0;
		let bestE1rmKg = 0;
		let bestSetVolumeKg = 0;
		let sessionVolumeKg = 0;
		let totalReps = 0;
		const prSetIds = /* @__PURE__ */ new Set();
		for (const s of wSets) {
			if (s.set_type === "warm-up" || s.reps <= 0) continue;
			totalReps += s.reps;
			const vol = s.weight_kg * s.reps;
			sessionVolumeKg += vol;
			if (vol > bestSetVolumeKg) bestSetVolumeKg = vol;
			if (s.weight_kg > heaviestWeightKg) heaviestWeightKg = s.weight_kg;
			const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
			if (e1rm > bestE1rmKg) bestE1rmKg = e1rm;
			if (s.weight_kg > runningMaxWeight || e1rm > runningMaxE1rm) {
				prSetIds.add(s.id);
				if (s.weight_kg > runningMaxWeight) runningMaxWeight = s.weight_kg;
				if (e1rm > runningMaxE1rm) runningMaxE1rm = e1rm;
			}
		}
		sessions.push({
			workoutId,
			dateIso,
			heaviestWeightKg: Number(heaviestWeightKg.toFixed(2)),
			bestE1rmKg: Number(bestE1rmKg.toFixed(2)),
			bestSetVolumeKg: Number(bestSetVolumeKg.toFixed(2)),
			sessionVolumeKg: Number(sessionVolumeKg.toFixed(2)),
			totalReps,
			sets: wSets,
			prSetIds
		});
	}
	return sessions;
}
/**
* Counts weekly hard sets per muscle (primary = 1.0, secondary = 0.5).
* Warm-up sets are excluded.
*/
function computeWeeklyHardSetsByMuscle(sets, catalogById, asOfDate = todayIso()) {
	const counts = {
		chest: 0,
		back: 0,
		shoulders: 0,
		biceps: 0,
		triceps: 0,
		forearms: 0,
		quads: 0,
		hamstrings: 0,
		glutes: 0,
		calves: 0,
		abs: 0,
		adductors: 0,
		abductors: 0,
		neck: 0
	};
	const cutoff = addDaysIso(asOfDate, -6);
	for (const s of sets) {
		if (s.deleted_at || s.set_type === "warm-up") continue;
		const dateIso = (s.completed_at ?? s.updated_at).slice(0, 10);
		if (dateIso < cutoff || dateIso > asOfDate) continue;
		const ex = catalogById.get(s.exercise_id);
		if (!ex) continue;
		counts[ex.primary_muscle] += 1;
		for (const sec of ex.secondary_muscles) counts[sec] += .5;
	}
	return counts;
}
// src/lib/state/lifting.svelte.ts
var META_KEY = "lifting_data_v1";
function emptyBlob() {
	return {
		workouts: [],
		workoutExercises: [],
		sets: [],
		routines: [],
		customExercises: [],
		favoriteExerciseIds: [],
		myEquipment: [],
		recentExerciseIds: []
	};
}
var LiftingState = class {
	loaded = false;
	workouts = [];
	workoutExercises = [];
	sets = [];
	routines = [];
	customExercises = [];
	favoriteExerciseIds = [];
	myEquipment = [];
	recentExerciseIds = [];
	activeWorkoutId = null;
	restSecondsLeft = 0;
	restInterval = null;
	#allExercises = derived(() => [...BUILTIN_EXERCISES, ...this.customExercises.filter((e) => !authState.user || e.user_id === authState.user.id)]);
	get allExercises() {
		return this.#allExercises();
	}
	set allExercises($$value) {
		return this.#allExercises($$value);
	}
	#exerciseById = derived(() => new Map(this.allExercises.map((e) => [e.id, e])));
	get exerciseById() {
		return this.#exerciseById();
	}
	set exerciseById($$value) {
		return this.#exerciseById($$value);
	}
	#activeWorkouts = derived(() => this.workouts.filter((w) => !w.deleted_at).sort((a, b) => b.started_at.localeCompare(a.started_at)));
	get activeWorkouts() {
		return this.#activeWorkouts();
	}
	set activeWorkouts($$value) {
		return this.#activeWorkouts($$value);
	}
	#completedWorkouts = derived(() => this.activeWorkouts.filter((w) => w.completed_at !== null));
	get completedWorkouts() {
		return this.#completedWorkouts();
	}
	set completedWorkouts($$value) {
		return this.#completedWorkouts($$value);
	}
	#activeWorkout = derived(() => this.activeWorkoutId ? this.workouts.find((w) => w.id === this.activeWorkoutId) ?? null : null);
	get activeWorkout() {
		return this.#activeWorkout();
	}
	set activeWorkout($$value) {
		return this.#activeWorkout($$value);
	}
	#weeklyHardSets = derived(() => computeWeeklyHardSetsByMuscle(this.sets, this.exerciseById, todayIso()));
	get weeklyHardSets() {
		return this.#weeklyHardSets();
	}
	set weeklyHardSets($$value) {
		return this.#weeklyHardSets($$value);
	}
	async ensureLoaded() {
		if (this.loaded) return;
		const data = (await idbGet("meta", META_KEY))?.value ?? emptyBlob();
		this.workouts = data.workouts ?? [];
		this.workoutExercises = data.workoutExercises ?? [];
		this.sets = data.sets ?? [];
		this.routines = data.routines ?? [];
		this.customExercises = data.customExercises ?? [];
		this.favoriteExerciseIds = data.favoriteExerciseIds ?? [];
		this.myEquipment = data.myEquipment ?? [];
		this.recentExerciseIds = data.recentExerciseIds ?? [];
		const openWorkout = this.workouts.find((w) => !w.deleted_at && !w.completed_at);
		this.activeWorkoutId = openWorkout?.id ?? null;
		this.loaded = true;
	}
	async persist() {
		const blob = {
			workouts: snapshot(this.workouts),
			workoutExercises: snapshot(this.workoutExercises),
			sets: snapshot(this.sets),
			routines: snapshot(this.routines),
			customExercises: snapshot(this.customExercises),
			favoriteExerciseIds: snapshot(this.favoriteExerciseIds),
			myEquipment: snapshot(this.myEquipment),
			recentExerciseIds: snapshot(this.recentExerciseIds)
		};
		await idbPut("meta", {
			key: META_KEY,
			value: blob
		});
	}
	startRestTimer(seconds = 90) {
		if (this.restInterval) clearInterval(this.restInterval);
		this.restSecondsLeft = seconds;
		this.restInterval = setInterval(() => {
			if (this.restSecondsLeft <= 1) {
				this.stopRestTimer();
				getPlatform().haptics.impact("success");
				appState.toast("Rest timer complete", "info");
			} else this.restSecondsLeft -= 1;
		}, 1e3);
	}
	stopRestTimer() {
		if (this.restInterval) {
			clearInterval(this.restInterval);
			this.restInterval = null;
		}
		this.restSecondsLeft = 0;
	}
	async toggleFavoriteExercise(id) {
		await this.ensureLoaded();
		this.favoriteExerciseIds = this.favoriteExerciseIds.includes(id) ? this.favoriteExerciseIds.filter((x) => x !== id) : [...this.favoriteExerciseIds, id];
		await this.persist();
	}
	async setMyEquipment(next) {
		await this.ensureLoaded();
		this.myEquipment = next;
		await this.persist();
	}
	async saveCustomExercise(input) {
		await this.ensureLoaded();
		const uid = authState.user?.id ?? "local-user";
		const id = input.id ?? `custom-${uuid().slice(0, 8)}`;
		const rec = {
			...input,
			id,
			slug: id,
			popularity_rank: 500,
			is_featured: false,
			source: "custom",
			user_id: uid
		};
		this.customExercises = [...this.customExercises.filter((e) => e.id !== id), rec];
		await this.persist();
		return rec;
	}
	async startWorkout(name = "Workout", routineId = null) {
		await this.ensureLoaded();
		const uid = authState.user?.id ?? "local-user";
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const workout = {
			id: uuid(),
			user_id: uid,
			name: name.trim() || "Workout",
			started_at: now,
			completed_at: null,
			notes: "",
			routine_id: routineId,
			updated_at: now,
			deleted_at: null
		};
		this.workouts = [workout, ...this.workouts];
		this.activeWorkoutId = workout.id;
		if (routineId) {
			const routine = this.routines.find((r) => r.id === routineId && !r.deleted_at);
			if (routine) for (const item of routine.items) await this.addExerciseToWorkout(workout.id, item.exercise_id, item.target_sets);
		}
		await this.persist();
		return workout;
	}
	async copyLastWorkout() {
		await this.ensureLoaded();
		const last = this.completedWorkouts[0];
		if (!last) return null;
		const w = await this.startWorkout(`${last.name} (Copy)`, last.routine_id);
		const prevExercises = this.workoutExercises.filter((we) => we.workout_id === last.id && !we.deleted_at).sort((a, b) => a.sort_order - b.sort_order);
		for (const pe of prevExercises) {
			const prevSets = this.sets.filter((s) => s.workout_exercise_id === pe.id && !s.deleted_at);
			await this.addExerciseToWorkout(w.id, pe.exercise_id, Math.max(1, prevSets.length));
		}
		return w;
	}
	getPreviousSetsForExercise(exerciseId, excludeWorkoutId) {
		const completedIds = new Set(this.completedWorkouts.filter((w) => w.id !== excludeWorkoutId).map((w) => w.id));
		const matching = this.sets.filter((s) => !s.deleted_at && s.exercise_id === exerciseId && completedIds.has(s.workout_id)).sort((a, b) => (b.completed_at ?? b.updated_at).localeCompare(a.completed_at ?? a.updated_at));
		if (matching.length === 0) return [];
		const lastWorkoutId = matching[0].workout_id;
		return matching.filter((s) => s.workout_id === lastWorkoutId).sort((a, b) => a.set_number - b.set_number);
	}
	async addExerciseToWorkout(workoutId, exerciseId, initialSets = 3, supersetId = null) {
		await this.ensureLoaded();
		const uid = authState.user?.id ?? "local-user";
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const existingCount = this.workoutExercises.filter((we) => we.workout_id === workoutId && !we.deleted_at).length;
		const we = {
			id: uuid(),
			user_id: uid,
			workout_id: workoutId,
			exercise_id: exerciseId,
			sort_order: existingCount,
			superset_id: supersetId,
			notes: "",
			updated_at: now,
			deleted_at: null
		};
		this.workoutExercises = [...this.workoutExercises, we];
		const prevSets = this.getPreviousSetsForExercise(exerciseId, workoutId);
		const newSets = Array.from({ length: initialSets }, (_, i) => {
			const prev = prevSets[i] ?? prevSets[prevSets.length - 1];
			return {
				id: uuid(),
				user_id: uid,
				workout_id: workoutId,
				workout_exercise_id: we.id,
				exercise_id: exerciseId,
				set_number: i + 1,
				weight_kg: prev?.weight_kg ?? 20,
				reps: prev?.reps ?? 10,
				rir: prev?.rir ?? 2,
				rpe: prev?.rpe ?? null,
				set_type: "working",
				notes: "",
				superset_id: supersetId,
				completed_at: null,
				updated_at: now,
				deleted_at: null
			};
		});
		this.sets = [...this.sets, ...newSets];
		this.recentExerciseIds = [exerciseId, ...this.recentExerciseIds.filter((x) => x !== exerciseId)].slice(0, 12);
		await this.persist();
		return we;
	}
	async addSet(workoutExerciseId) {
		const we = this.workoutExercises.find((x) => x.id === workoutExerciseId);
		if (!we) return;
		const existing = this.sets.filter((s) => s.workout_exercise_id === workoutExerciseId && !s.deleted_at).sort((a, b) => a.set_number - b.set_number);
		const last = existing[existing.length - 1];
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const s = {
			id: uuid(),
			user_id: we.user_id,
			workout_id: we.workout_id,
			workout_exercise_id: we.id,
			exercise_id: we.exercise_id,
			set_number: existing.length + 1,
			weight_kg: last?.weight_kg ?? 20,
			reps: last?.reps ?? 10,
			rir: last?.rir ?? 2,
			rpe: last?.rpe ?? null,
			set_type: last?.set_type ?? "working",
			notes: "",
			superset_id: we.superset_id,
			completed_at: null,
			updated_at: now,
			deleted_at: null
		};
		this.sets = [...this.sets, s];
		await this.persist();
	}
	async updateSet(setId, patch) {
		const now = (/* @__PURE__ */ new Date()).toISOString();
		this.sets = this.sets.map((s) => s.id === setId ? {
			...s,
			...patch,
			updated_at: now
		} : s);
		await this.persist();
	}
	async toggleSetComplete(setId) {
		const s = this.sets.find((x) => x.id === setId);
		if (!s) return;
		const completed_at = s.completed_at ? null : (/* @__PURE__ */ new Date()).toISOString();
		await this.updateSet(setId, { completed_at });
		if (completed_at) {
			getPlatform().haptics.impact("light");
			this.startRestTimer(90);
		}
	}
	async deleteSet(setId) {
		await this.updateSet(setId, { deleted_at: (/* @__PURE__ */ new Date()).toISOString() });
	}
	async finishWorkout(workoutId) {
		const now = (/* @__PURE__ */ new Date()).toISOString();
		this.sets = this.sets.map((s) => s.workout_id === workoutId && !s.deleted_at && !s.completed_at ? {
			...s,
			completed_at: now,
			updated_at: now
		} : s);
		this.workouts = this.workouts.map((w) => w.id === workoutId ? {
			...w,
			completed_at: now,
			updated_at: now
		} : w);
		if (this.activeWorkoutId === workoutId) this.activeWorkoutId = null;
		this.stopRestTimer();
		getPlatform().haptics.impact("success");
		await this.persist();
		appState.toast("Workout saved!", "success");
	}
	async saveRoutineFromWorkout(workoutId, name) {
		const uid = authState.user?.id ?? "local-user";
		const items = this.workoutExercises.filter((we) => we.workout_id === workoutId && !we.deleted_at).sort((a, b) => a.sort_order - b.sort_order).map((we) => ({
			exercise_id: we.exercise_id,
			target_sets: Math.max(1, this.sets.filter((s) => s.workout_exercise_id === we.id && !s.deleted_at).length)
		}));
		const routine = {
			id: uuid(),
			user_id: uid,
			name: name.trim() || "Routine",
			items,
			updated_at: (/* @__PURE__ */ new Date()).toISOString(),
			deleted_at: null
		};
		this.routines = [routine, ...this.routines];
		await this.persist();
		appState.toast(`Saved routine "${routine.name}"`, "success");
	}
	async saveImportedWorkouts(workouts, workoutExercises, sets) {
		await this.ensureLoaded();
		this.workouts = [...workouts, ...this.workouts];
		this.workoutExercises = [...workoutExercises, ...this.workoutExercises];
		this.sets = [...sets, ...this.sets];
		await this.persist();
	}
};
var liftingState = new LiftingState();
export { formatRecordValue as a, findSubstitutes as c, estimate1RmEpley as i, REP_BENCHMARKS as n, summarizeExerciseSessions as o, computeExerciseRecords as r, filterExercises as s, liftingState as t };

//# sourceMappingURL=lifting.svelte.js.map