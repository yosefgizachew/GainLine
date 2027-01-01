# TrackFuel Open-Beta Tester Guide

Thank you for testing **TrackFuel**! Here is a quick guide to get started and report issues.

## 1. Getting Started
- Open **https://trackfuel-fit.vercel.app** (or install the Android APK from `/download`).
- Tap **Continue with Google** to create your account or sign in.
- Complete the onboarding questionnaire once; returning logins skip onboarding automatically.

## 2. Key Flows to Test
- **Workout Logging (Online & Offline):** Start a workout on **Workout**, log sets (including partial reps if desired), and tap **Finish Workout**. Workouts save locally first (`Saved locally`) and sync automatically (`Synced`) when online.
- **Routines & History:** Create/edit routines under **Workout → Routines** and inspect past sessions + exercise progression under **Workout → History**.
- **Nutrition & Adaptive Targets:** Log foods on **Food** (with flexible calorie/macro ranges) and weigh in on **Progress** to test adaptive TDEE check-ins.
- **Body Measurements & Analytics:** Record monthly measurements in **Profile → Body Measurements** and inspect weekly/global charts in **Analytics**.

## 3. Reporting Bugs & Feedback
- Open **Profile → Report a Bug / Beta Feedback** (`/feedback`).
- Select a category (`Bug`, `Sync`, `UI`, `Performance`, or `Other`) and describe what happened and what you expected. Your app version and platform are attached automatically.

## 4. Sensitive Information Notice
- **Do not enter** passwords, API keys, payment card numbers, or sensitive medical/private information into workout notes, custom food names, or bug reports.

## 5. Known Beta Limitations
- **Database migrations:** Ensure `0015_analytics_reports.sql`, `0016_body_measurements.sql`, and `0017_beta_readiness_delete_and_feedback.sql` are applied in hosted Supabase for full cloud sync of analytics reports, monthly measurements, account deletion, and beta feedback.
- **Routines & Cardio:** Routines and cardio logs currently persist locally in IndexedDB; workout sessions (`workouts`, `workout_exercises`, `sets`) sync to Supabase.
