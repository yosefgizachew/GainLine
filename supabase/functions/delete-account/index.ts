// Supabase Edge Function: delete-account
// Deletes all user-scoped rows, storage objects in `avatars`, and the auth user via service role.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const USER_TABLES = [
  'weekly_analytics_reports',
  'analytics_preferences',
  'body_measurements',
  'beta_feedback',
  'block_session_exercises',
  'block_sessions',
  'block_weeks',
  'training_blocks',
  'session_feedback',
  'user_muscle_landmarks',
  'weekly_muscle_summaries',
  'home_card_settings',
  'routine_sets',
  'routine_exercises',
  'workout_routines',
  'sets',
  'workout_exercises',
  'workouts',
  'cardio_logs',
  'step_logs',
  'weekly_plan_days',
  'weekly_plans',
  'weekly_targets',
  'food_logs',
  'custom_foods',
  'saved_meals',
  'weight_logs',
  'weekly_checkins',
  'import_aliases',
  'user_exercise_preferences',
  'exercises',
  'profiles',
];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), { status: 401 });
    }

    const url = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const userId = userData.user.id;
    const admin = createClient(url, serviceKey);

    // 1. Delete avatar objects under <userId>/
    const { data: files } = await admin.storage.from('avatars').list(userId);
    if (files && files.length > 0) {
      await admin.storage.from('avatars').remove(files.map((f) => `${userId}/${f.name}`));
    }

    // 2. Delete rows from all user-scoped tables
    for (const table of USER_TABLES) {
      await admin.from(table).delete().eq('user_id', userId);
    }

    // 3. Delete auth user
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) {
      return new Response(JSON.stringify({ error: delErr.message }), { status: 500 });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
