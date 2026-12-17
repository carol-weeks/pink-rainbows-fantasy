# Pink Rainbows Fantasy

An accessible story game for blind and sighted players, for Linux (GTK3 on NixOS), Windows and Android.

The Rainbow Bridge has lost its colors! Travel through five lands to win five Heart Gems:

1. Cloud Meadow, with Princess Puffcloud and the pink fluffy unicorns.
2. Cuddle Cub Forest, with the bear cubs Hugsley, Giggles, Brave Bramble and Dreamy.
3. Berry Patch Village, with Poppy Berrybake the strawberry baker and Pudding the hedgehog.
4. Starlight Fashion City, with Stella Starshine the fashion designer doll and Coco Glitterpin.
5. The Rainbow Bridge, where Grumble Cloud is waiting.

Every character, story, question, sound and song in this game is original.

## In the style of Thunder Ridge Heroes (version 1.3.0)

Pink Rainbows Fantasy now plays, looks and works like Thunder Ridge Heroes, with its own story and characters:

- It starts with Who is playing, and on Windows and Android it first asks whether you use a screen reader.
- The story is one guided path: Grandmother Willowbelle's fairy tale, the opening, choosing your Heart Charm (Kindness, Courage or Imagination), then each land's story, its three activities one after another with a result screen after each, and a Chapter Complete screen with the Heart Gem. Ending pages close the story.
- Every screen has a big title, a row of pictures and its own color, with large white rounded buttons and a button bar: Hear again (R), Menu (Escape), Help (F1) and Settings.
- Read aloud reads the words and every numbered choice. F2 turns it on or off, F3 sound effects, F4 music. Settings has the level, read aloud, sound and music with volumes, a timer for the question games, large text and high contrast.
- Stories saved before 1.3.0 carry on in the same land. The look is in `www/look.js`.

## For ages 4 and up, and grown-ups too

Choose a level on the opening screen. Each player keeps their own level, so a whole family can play together.

- **Little Star, ages 4 to 6:** short story text, two choices per question, 3 by 3 mazes, short dances, 3 sticker pairs, simple recipes, two-guest tea tables, and teamwork with two choices. A grown-up can read along.
- **Explorer, ages 7 to 12:** the full story, three choices per question, and medium mazes and puzzles.
- **Grown-up Challenge, teens and adults:** real science, nature and fashion history trivia with four choices (rainbow optics, bears, botany, baking chemistry, fashion history), 7 by 7 mazes, long dances, 6 sticker pairs, tricky recipes and four-guest seating puzzles.

## The fairy tale

The story comes with a fairy tale: The Tale of the Rainbow Hearts, told by Grandmother Willowbelle, the old wishing willow at the edge of Cloud Meadow. She tells how the Rainbow Bridge was first made from five Heart Gems, one page before each land, and how the tale ends after the rainbow comes back. Each level has its own telling. Players can skip it, go back a page, or hear the whole tale so far. The tale is in `www/fairytale.js`; the original story text is unchanged.

## What you can do

- **Story:** each land has trivia, a maze that is new every time, and a teamwork challenge.
- **Fun Corner:** Dress-Up Studio (with a closet for your favorite looks), Unicorn Spa, Berry Bake-Off, Dance Party, Sticker Pairs, Tea Party Planner, and replays of every story activity.
- **Song Room:** three songs written for this game, Cloud Pony Parade, Jelly Bear Bounce and Runway Starshine, with their words on screen. You can also play your own music files, such as songs you have bought: on Linux, put them in `~/Music/Pink Rainbows Fantasy`; on Windows and Android, choose "Add my own song".
- **Sign in and save progress:** players, an optional password, automatic saving, and Continue my story.
- **My scores:** your best stars in every activity, your Heart Gems and your closet.
- **Help:** ten help pages inside the app (F1), including one about ages and levels.

## Accessibility

- Works with Orca and Linda (Linux), NVDA, JAWS and Narrator (Windows), and TalkBack (Android).
- After every choice, focus moves to the new story text so the screen reader reads it.
- Number keys pick choices, F2 returns to the story, and Escape stops the voice and music.
- The game's own voice is off by default, so it never talks over a screen reader.
- Large text with an extra-large option, a thick focus outline, and high-contrast and dark modes on Windows and Android.
- Sound effects and music can be turned off or made quieter.

## Build

- Linux: `nix-build`, then `result/bin/pink-rainbows-fantasy`.
- Windows: `windows/make-zip.sh` makes `build/PinkRainbowsFantasy-Windows.zip`.
- Android: `cd mobile/android && nix-shell sdk.nix --run ./build.sh` makes `build/PinkRainbowsFantasy.apk`. It is debug signed.

All three versions share the game in `www/`: `content.js` holds the story, `fairytale.js` the fairy tale, `activities.js` the activities, `engine.js` the story flow and saving, and `sounds.js` the sounds and music. The Linux app (`linux/main.js`) and the web app (`www/app.js`) only draw the screens.

## Tests

- `node tests/test_engine.js`: robot players finish every activity and the whole story.
- `node tests/test_web.js`: the Windows and Android app.
- `nix-build && tests/test_gui.sh`: plays the GTK3 window on a hidden screen. It uses private folders and no accessibility bus, so it is safe while a screen reader is running.

## License

Copyright (C) 2026 Carol and Josh.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. See `LICENSE`.
