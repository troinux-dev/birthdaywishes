# Onboarding ad (9:16, looping)

`wish-well-onboarding-9x16.mp4`: 1080×1920, 30 fps, 26.8 s, no sound (add a trending sound in TikTok or Reels). It loops seamlessly: the first and last frames are the plain brand background.

![Storyboard](storyboard.jpg)

| Time | Scene | Screen (real app, dev build) |
|---|---|---|
| 0–2.6 s | Hook: "Never miss a birthday again." | Logo |
| 2.6–6.0 | 1 · Add their birthday | New event, tap Create event |
| 6.0–9.0 | 2 · Make it theirs | Owner page with Customize |
| 9.0–12.0 | 3 · Invite everyone | Invite sheet, tap WhatsApp |
| 12.0–15.4 | 4 · Wishes stay sealed | Wish form → Wish sealed |
| 15.4–18.4 | 5 · Celebrate together | Celebration page |
| 18.4–21.4 | 6 · See who's joined | Views: guests vs wishes |
| 21.4–24.2 | **Coming soon:** hand it to the birthday star | Page transfer teaser |
| 24.2–26.8 | Wish Well · Start your first page · wishwellhq.vercel.app | Logo |

Safe zones: captions sit at the top, and the phone stops about 240 px above the bottom so platform buttons don't cover it.

**Rebuild:**
1. Run the app on port 3123 against the mock, then run `capture_screens.py` and `capture_screens_retakes.py`. The screens use demo data only, with no real names or emails.
2. Run `render.py`. It films `ad.html` frame by frame and writes one file per scene, then joins them.

**Update when page transfer ships:** remove "Coming soon" and show the real flow.
