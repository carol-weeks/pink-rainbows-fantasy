// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: "The Tale of the Rainbow Hearts", a fairy tale told by Grandmother Willowbelle,
// the old wishing willow whose roots reach every land of the kingdom.
// Copyright (C) 2026 Carol and Josh. Every word, character and idea here is original.
//
// Pages open the story, one page comes before each of the five lands (keyed by chapter id), and pages
// close the story after the rainbow comes back. Every page has three versions, one for each level:
// "little" (Little Star, ages 4 to 6), "explorer" (ages 7 to 12) and "grownup" (teens and adults).
// The word name in curly brackets becomes the player's name.
// The game's original story text is not here; it is unchanged in content.js.
"use strict";

var FAIRY_TALE = {
  title: "The Tale of the Rainbow Hearts",
  teller: "Grandmother Willowbelle",
  opening: {
    little: [
      "Once upon a time, at the edge of Cloud Meadow, there grew a very old willow tree. Her name was Grandmother Willowbelle. Her leaves were silver, and they whispered stories.",
      "\"Sit with me, little one,\" said Grandmother Willowbelle. \"I will tell you the Tale of the Rainbow Hearts.\"",
      "Long ago, there was no Rainbow Bridge. The unicorns, the bear cubs, the bakers and the designers all lived far apart. They were lonely.",
      "So the friends each gave a Heart Gem: pink for joy, green for hugs, red for sharing and violet for dreams. The sun gave a gold one for friendship. Together the gems made the Rainbow Bridge!",
      "But one little grey cloud watched from far away. Nobody asked him to play. \"Now a storm has come,\" says Grandmother Willowbelle. \"The kingdom needs a hero. And the hero is you, {name}.\""
    ],
    explorer: [
      "Once upon a time, at the very edge of Cloud Meadow, there grew a willow tree so old that nobody could remember when she was small. Her name was Grandmother Willowbelle. Her long leaves were silver, and when the wind blew through them, they whispered.",
      "Grandmother Willowbelle's roots ran deep under the whole kingdom: under the clouds, the forest, the berry gardens and the city of stars. So she had heard every story ever told. \"Come and sit in my shade,\" she said, \"and I will tell you the Tale of the Rainbow Hearts.\"",
      "Long, long ago, there was no Rainbow Bridge. The pink fluffy unicorns lived up in the clouds, the bear cubs lived in the forest, the bakers lived in the berry village, and the designers lived in their sparkling city. Each land was lovely, but each land was alone, and nobody could visit their friends.",
      "One spring, a brave girl from the berry village had an idea. She asked every land to give one Heart Gem, a little piece of what they loved most. The unicorns gave a pink gem full of joy. The bear cubs gave a green gem full of hugs. The bakers gave a red gem full of sharing. The designers gave a violet gem full of dreams. Then the sun smiled and gave a gold gem full of friendship, and the five gems together made a bridge of light across the sky. That was the very first Rainbow Bridge.",
      "Everyone danced at the first Rainbow Festival. But far away, one small grey cloud watched. He was grey when all the other clouds were white, and nobody thought to ask him to join in. Year after year he watched, and year after year he grew a little grumblier. \"And last night,\" whispers Grandmother Willowbelle, \"that grumbly cloud became a storm. The kingdom needs a hero now, {name}. I think that hero is you.\""
    ],
    grownup: [
      "Once upon a time, at the far edge of Cloud Meadow, where the soft hills spill over into open sky, there grew a willow so ancient that even the oldest unicorn could not recall her as a sapling. She was Grandmother Willowbelle. Her leaves hung like silver rain, and when the wind combed through them, they murmured in a voice that was half breeze and half memory.",
      "Her roots had wandered for centuries beneath the whole kingdom: under the cloud pastures, through the dark loam of the forest, among the berry gardens and beneath the glittering foundations of the city. Through those roots she had listened to every lullaby, every quarrel and every reconciliation the kingdom had ever known. \"Sit a while,\" she said, \"and I will tell you the Tale of the Rainbow Hearts, as it was told to me by the rain.\"",
      "In the beginning, the kingdom was not one kingdom at all. It was five lands, each beautiful and each alone. The unicorns grazed on clouds and never came down. The bear cubs knew every tree in their forest and nothing beyond it. The bakers of the berry village fed one another and wondered who else might be hungry. The designers of the city made wonders that only they ever saw. Every land had something the others needed, and no way to give it.",
      "It was a baker's daughter, plain-spoken and stubborn, who walked to every land and asked a simple question: what do you love most, and would you share a piece of it? The unicorns gave a pink gem, holding their joy. The bear cubs gave a green gem, holding their gentleness. The bakers gave a red gem, holding their generosity. The designers gave a violet gem, holding their imagination. And when the four gems were laid in a row, the sun itself leaned down and set a fifth among them, a gold gem holding friendship, because it is friendship that turns gifts into a bridge. Light leapt from gem to gem, and the first Rainbow Bridge arched across the sky.",
      "There was a great festival that night. But the tale does not end with the festival, because someone was left out of it. At the edge of the sky drifted a small grey cloud, darker than his brothers and shy of his own thunder. No one was unkind to him; it was simply that no one thought of him at all, and for a lonely heart that can be worse. He watched every festival from afar, and his silence curdled slowly into grumbling. \"Last night,\" says Grandmother Willowbelle, her leaves going very still, \"the grumbling finally broke into a storm. The kingdom needs someone who can see past the thunder, {name}. I believe that someone is you.\""
    ]
  },
  chapters: {
    cloud: {
      little: "Grandmother Willowbelle says: \"The unicorns gave the first gem. It was pink, for joy. Twinkle the foal loves to giggle, and giggles are a kind of joy too. Let's go and help them!\"",
      explorer: "Grandmother Willowbelle's leaves rustle. \"The unicorns of Cloud Meadow gave the very first Heart Gem,\" she says. \"It was pink, and it held their joy. Long ago, the first Princess Puffcloud carried it down from the clouds in her mane. Her great, great granddaughter leads the herd today, and little Twinkle sneezes sparkles whenever she is happy. Joy is still the unicorns' greatest gift. Remember that, when you climb the cloud stairs.\"",
      grownup: "\"Joy came first,\" Grandmother Willowbelle tells you, \"and that is no accident. The unicorns of Cloud Meadow gave the pink gem freely, before anyone else had agreed, simply because they could not bear to keep their happiness to themselves. The Princess Puffcloud of today is that first princess's descendant, and her foal Twinkle has the old family habit of sneezing sparkles when delight gets too big to hold in. Joy is light, but it is not frivolous. It is the courage to begin.\""
    },
    forest: {
      little: "\"The bear cubs gave a green gem, for hugs,\" says Grandmother Willowbelle. \"Even shy Bramble is very brave. Let's go and see!\"",
      explorer: "\"Next,\" says Grandmother Willowbelle, \"the bear cubs gave a green Heart Gem, full of hugs and gentle feelings. Bear cubs know that being kind is not always easy. Sometimes it means being brave, like a shy cub who speaks up for a friend. Long ago, the cubs hid their gem in a nest of moss so it would always feel cozy. Hugsley, Giggles, Bramble and Dreamy still look after the forest the same way.\"",
      grownup: "\"The forest gave gentleness,\" says Grandmother Willowbelle, \"and gentleness is often mistaken for weakness by people who have never tried it. The bear cubs understood that comfort, humor, patience and remembering what others wish for are all kinds of strength. The green gem has always felt most at home in moss and shade. You will meet Brave Bramble there. Watch the quiet ones, my dear. They are frequently the bravest in the room.\""
    },
    berry: {
      little: "\"The bakers gave a red gem, for sharing,\" says Grandmother Willowbelle. \"Poppy loves to share her cakes. Yum! Let's go and help her bake!\"",
      explorer: "\"Do you remember the brave girl who first asked everyone for a Heart Gem?\" asks Grandmother Willowbelle. \"She lived in Berry Patch Village, and she was Poppy Berrybake's great, great grandmother! The bakers gave a red gem, full of sharing. That is why Poppy always bakes enough for one more guest. In Berry Patch Village, there is always a seat for somebody new.\"",
      grownup: "\"Here is a secret the village keeps with some pride,\" Grandmother Willowbelle says, and her leaves seem to smile. \"The stubborn girl who walked to every land and started the bridge was a Berrybake. Poppy is her great, great granddaughter, flour on her nose just like her ancestor. The red gem holds generosity, and the Berrybake rule has been the same for five generations: always bake for one more than you expect. Somebody unexpected always comes.\""
    },
    city: {
      little: "\"The designers gave a violet gem, for dreams,\" says Grandmother Willowbelle. \"Stella makes dresses from moonbeams! Let's go to the big show!\"",
      explorer: "\"The designers of Starlight Fashion City gave a violet Heart Gem,\" says Grandmother Willowbelle, \"and it was full of dreams and imagination. They believe that everyone should get to dress like the person they feel like inside. Stella Starshine sews with moonbeams and ribbon, and Coco Glitterpin can make anyone feel like a star. Every year, the violet gem sits in the crown at the Grand Moonbeam Show.\"",
      grownup: "\"Imagination was the city's gift,\" Grandmother Willowbelle says. \"The designers gave the violet gem because they believed something lovely ought to be possible for everyone, not only for those who could already picture it. Stella Starshine works in that tradition: moonbeams and ribbon, yes, but really the art of showing people who they might become. Coco Glitterpin works the same magic with a hundred clips. The violet gem crowns the Grand Moonbeam Show each year, a reminder that the bridge itself began as somebody's daydream.\""
    },
    bridge: {
      little: "\"The sun gave a gold gem, for friendship,\" says Grandmother Willowbelle. \"Grumble Cloud has it now. He is not bad. He is just lonely. What do you think a lonely cloud needs?\"",
      explorer: "Grandmother Willowbelle's voice grows soft. \"The last gem was gold,\" she says, \"and the sun gave it for friendship. It is the gem that holds all the others together. Now it is inside Grumble Cloud, because friendship is the very thing he has been missing all these years. Storms cannot be beaten by shouting, my dear. But a lonely heart can be warmed. Go gently.\"",
      grownup: "Grandmother Willowbelle is quiet for a long moment. \"The gold gem was the sun's gift, and it was friendship, the gem that makes the other four into a bridge rather than a row of pretty stones. It is fitting, and a little sad, that it ended up inside Grumble Cloud. He did not steal it out of spite. I think he took it because it was the one thing he had watched the whole kingdom enjoy without him. You cannot win that gem back by force. You can only offer it to him first.\""
    }
  },
  ending: {
    little: [
      "Grandmother Willowbelle's silver leaves dance. \"You did it, {name}! The Rainbow Bridge is shining again!\"",
      "And Grumble Cloud? He is not grumbly any more. Now his job is to make gentle rain, so the sun can make rainbows.",
      "Every year at the Rainbow Festival, Grumble Cloud is the very first guest. Nobody ever forgets to ask him to play again.",
      "\"Remember,\" says Grandmother Willowbelle, \"anyone can be a friend. Even a grumpy cloud. The end.\" Sweet dreams, little star."
    ],
    explorer: [
      "Grandmother Willowbelle's silver leaves shimmer and dance in the breeze. \"So that is how you brought back the rainbow, {name},\" she says. \"And now I can tell you how the tale ends.\"",
      "Grumble Cloud never went back to the edge of the sky. The unicorns gave him a job: every morning after the stars go out, he sprinkles a gentle shower over the kingdom, so the sun can shine through and paint the Rainbow Bridge brighter than ever. It turns out that rainbows need a little rain after all.",
      "At every Rainbow Festival since, Grumble Cloud has been the guest of honor. Hugsley saves him the first hug, Poppy bakes him a cloud-shaped tart, Stella made him a new silver scarf for winter, and Twinkle still sneezes sparkles all over him. He rumbles with laughter every time.",
      "\"And here is the last secret of the tale,\" whispers Grandmother Willowbelle. \"There were five Heart Gems in the bridge. But now there is a sixth heart in the story, and it is yours. Whenever you invite someone who is left out, the rainbow shines a little brighter. The end.\""
    ],
    grownup: [
      "Grandmother Willowbelle's leaves lift and stir, catching the colors of the restored bridge. \"Well, {name},\" she says, \"the rain has told me what happened on the bridge, and I think it is time I finished the tale properly.\"",
      "Grumble Cloud did not drift back to the edge of the sky. Princess Puffcloud, in the old spirit of the unicorns, offered him a place and a purpose: every morning he lets down a fine, gentle rain over the five lands, and the sun shines through it. It was a quiet revelation to the whole kingdom that the bridge had always depended on rain as much as on light. The thing they had overlooked had been part of the rainbow from the start.",
      "Every Rainbow Festival now opens the same way. Before a single dance begins, someone walks to the edge of the sky and asks whether anyone out there would like to join in. It is usually a bear cub. Sometimes it is a baker, carrying a tart for one more guest than expected. Grumble Cloud, wrapped in a silver scarf, is the first to cheer when someone new arrives.",
      "\"Here is what I have learned in all my years of listening,\" says Grandmother Willowbelle. \"Joy, gentleness, generosity and imagination are wonderful gifts. But it was friendship that made them a bridge, and friendship is only real when it reaches the ones at the edge. The bridge held five gems. The story now holds a sixth heart, and it is yours. Use it well. The end.\""
    ]
  }
};
