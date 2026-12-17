// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: the story, characters, questions and song words.
// Copyright (C) 2026 Carol and Josh. Every character, story line and song here is original.
"use strict";

var CHARACTERS = {
  puffcloud: {name: "Princess Puffcloud", about: "a pink fluffy unicorn with a cotton-candy mane who leads the Cloud Meadow herd"},
  twinkle: {name: "Twinkle", about: "a tiny pink unicorn foal who giggles whenever she sneezes sparkles"},
  hugsley: {name: "Hugsley", about: "a honey-colored bear cub who gives the warmest hugs in the forest"},
  giggles: {name: "Giggles", about: "a lilac bear cub who can turn any frown upside down with a joke"},
  bramble: {name: "Brave Bramble", about: "a mossy-green bear cub who is a little shy but very brave"},
  dreamy: {name: "Dreamy", about: "a sky-blue bear cub who remembers everybody's wishes"},
  poppy: {name: "Poppy Berrybake", about: "a cheerful girl who runs the Berry Patch bakery"},
  pudding: {name: "Pudding", about: "Poppy's hedgehog helper, who rolls into a ball when the oven dings"},
  stella: {name: "Stella Starshine", about: "a fashion designer doll who sews outfits from moonbeams and ribbon"},
  coco: {name: "Coco Glitterpin", about: "Stella's best friend, a hair stylist with a hundred sparkly clips"},
  grumble: {name: "Grumble Cloud", about: "a grey storm cloud who took the rainbow's colors because nobody ever invited him to play"}
};

var STORY = {
  title: "Pink Rainbows Fantasy",
  intro: "Welcome to the Rainbow Hearts Kingdom, a land of candy-floss clouds, whispering forests, berry gardens and a glittering city of stars. Every morning the great Rainbow Bridge shines across the sky and joins all the lands together. But last night a grumbly grey storm rolled in, and when the sun came up, the Rainbow Bridge had lost its colors. Without it, the friends of the kingdom cannot visit one another. Princess Puffcloud, the pink fluffy unicorn, has asked for your help. Five Heart Gems hold the bridge's colors, and each one is hidden in a different land. To win a Heart Gem, you will answer trivia questions, find your way through a maze, and work together with your new friends in a teamwork challenge. Are you ready to bring back the rainbow?",
  ending: "With all five Heart Gems shining, you and your friends climb the Rainbow Bridge together. Grumble Cloud floats nearby, looking sad. Princess Puffcloud asks him why he took the colors. In a small rumbly voice he says that nobody ever asked him to play. So Hugsley gives him a hug, Poppy gives him a berry tart, Stella makes him a silver scarf, and Twinkle sneezes sparkles all over him. Grumble Cloud laughs so hard that he rains a gentle shower, and the sun shines through it. The Rainbow Bridge blazes with color brighter than ever before. Everyone dances on the bridge until the stars come out. The kingdom will never forget that you brought back the rainbow, and that you showed everyone that a friend can be found in the grumpiest cloud."
};

// Each chapter: a land, a Heart Gem color, three activities to win the gem.
var CHAPTERS = [
  {id: "cloud", land: "Cloud Meadow", gem: "pink", friends: ["puffcloud", "twinkle"],
   intro: "You float up a staircase of soft clouds to Cloud Meadow, where the pink fluffy unicorns live. Princess Puffcloud tosses her cotton-candy mane and smiles. Her foal, Twinkle, sneezes and a puff of sparkles tumbles out. The Pink Heart Gem is hidden somewhere in the cloud maze, Puffcloud says, but first she would like to know how much you know about unicorns and rainbows. And Twinkle needs help getting the herd ready for the sunrise parade.",
   activities: [{kind: "trivia", bank: "cloud", title: "Unicorn and Rainbow Trivia"},
     {kind: "maze", theme: "cloud", title: "The Cloud Maze"},
     {kind: "team", id: "parade", title: "Teamwork: The Sunrise Parade"}],
   outro: "The herd trots in a perfect parade line, and at the end of the cloud maze you find the Pink Heart Gem, glowing like a sunrise. Princess Puffcloud lifts it onto the Rainbow Bridge, and a pink stripe shines across the sky. Twinkle sneezes for joy."},
  {id: "forest", land: "Cuddle Cub Forest", gem: "green", friends: ["hugsley", "giggles", "bramble", "dreamy"],
   intro: "The rainbow path leads down into Cuddle Cub Forest, where the trees whisper and the bear cubs live. Hugsley the honey bear runs up and gives you a huge hug. Giggles tells you a joke about a sleepy pinecone. Brave Bramble hides shyly behind a tree, and Dreamy waves from a hammock. The Green Heart Gem is across Wobbly Creek, but the old bridge has washed away. The cubs need to build a new one together, and they want to know how good you are at understanding feelings.",
   activities: [{kind: "trivia", bank: "forest", title: "Feelings and Friendship Trivia"},
     {kind: "team", id: "bridge", title: "Teamwork: Build the Hug Bridge"},
     {kind: "maze", theme: "forest", title: "The Whispering Forest Maze"}],
   outro: "The Hug Bridge holds strong, and on the other side of the forest maze the Green Heart Gem sparkles in a nest of moss. Brave Bramble is the one who reaches it first, and everyone cheers. A green stripe appears on the Rainbow Bridge."},
  {id: "berry", land: "Berry Patch Village", gem: "red", friends: ["poppy", "pudding"],
   intro: "The next stop is Berry Patch Village, where every cottage smells of warm jam. Poppy Berrybake waves from the door of her bakery, with flour on her nose and a strawberry clip in her hair. Her hedgehog Pudding rolls across the floor to say hello. The storm blew all of Poppy's berries into the hedge maze, and the Red Heart Gem was baked into her prize-winning cake by mistake! To get it back, you must help her pick the berries and bake a brand new cake with the whole village.",
   activities: [{kind: "trivia", bank: "berry", title: "Berry and Baking Trivia"},
     {kind: "maze", theme: "berry", title: "The Berry Hedge Maze"},
     {kind: "team", id: "bakeoff", title: "Teamwork: The Village Bake Day"}],
   outro: "The new cake comes out of the oven golden and perfect. Pudding rolls into a ball when the oven dings, and out of the old cake pops the Red Heart Gem, only a little bit sticky. A red stripe glows across the sky."},
  {id: "city", land: "Starlight Fashion City", gem: "violet", friends: ["stella", "coco"],
   intro: "Beyond the village, the towers of Starlight Fashion City sparkle like a jewelry box. Stella Starshine, the city's famous fashion designer doll, is getting ready for the Grand Moonbeam Show, but the storm blew all her outfits into the Mirror Maze. Coco Glitterpin is busy fixing everyone's hair with her hundred sparkly clips. The Violet Heart Gem is the centerpiece of the show crown, and the show can only start when the team is ready.",
   activities: [{kind: "trivia", bank: "city", title: "Colors and Fashion Trivia"},
     {kind: "maze", theme: "city", title: "The Mirror Maze"},
     {kind: "team", id: "show", title: "Teamwork: Backstage at the Moonbeam Show"}],
   outro: "The Grand Moonbeam Show is a dazzling success. As the last model twirls down the runway, Stella lifts the show crown and hands you the Violet Heart Gem. A violet stripe shimmers onto the Rainbow Bridge."},
  {id: "bridge", land: "The Rainbow Bridge", gem: "gold", friends: ["puffcloud", "hugsley", "poppy", "stella"],
   intro: "All your friends meet at the foot of the Rainbow Bridge. Four stripes glow, but the middle of the bridge is still grey, and Grumble Cloud is hiding there, rumbling to himself. The last Heart Gem, the Gold one, is inside him. Princess Puffcloud says that storms cannot be beaten by shouting. It will take everything you have learned: kindness, clever thinking and teamwork.",
   activities: [{kind: "trivia", bank: "bridge", title: "Grand Rainbow Trivia"},
     {kind: "team", id: "kindness", title: "Teamwork: The Kindness Circle"},
     {kind: "maze", theme: "bridge", title: "The Storm Cloud Maze"}],
   outro: ""}
];

var TRIVIA = {
  cloud: [
    ["How many colors are usually named in a rainbow?", ["Seven", "Three", "Twelve"], 0, "Red, orange, yellow, green, blue, indigo and violet make seven."],
    ["In stories, how many horns does a unicorn have?", ["One", "Two", "None"], 0, "A unicorn has one horn on its forehead."],
    ["What do you need to see a rainbow?", ["Sunshine and raindrops", "Snow and wind", "Only clouds"], 0, "Sunlight shining through raindrops makes a rainbow."],
    ["What is a baby horse called?", ["A foal", "A cub", "A kitten"], 0, "A baby horse, or a baby unicorn in stories, is a foal."],
    ["Which color is at the top of a rainbow?", ["Red", "Violet", "Green"], 0, "Red is on the outside, at the top of the arch."],
    ["What are clouds mostly made of?", ["Tiny drops of water", "Cotton", "Smoke"], 0, "Clouds are made of tiny water drops or ice crystals."],
    ["Which animal is a unicorn most like?", ["A horse", "A fish", "A bird"], 0, "Unicorns in stories look like horses with a horn."],
    ["What color do you get by mixing red and white paint?", ["Pink", "Blue", "Black"], 0, "Red and white make pink, like Princess Puffcloud."]
  ],
  forest: [
    ["Your friend drops her ice cream and starts to cry. What is a kind thing to do?", ["Ask if she is okay and offer to share", "Laugh at her", "Walk away"], 0, "Checking on a friend and sharing shows you care."],
    ["Which word means feeling happy and excited?", ["Joyful", "Grumpy", "Sleepy"], 0, "Joyful means full of happiness."],
    ["What can you say when you make a mistake that hurts someone?", ["I am sorry", "It is your fault", "Nothing"], 0, "Saying sorry helps make things right."],
    ["What do bears like to eat in stories?", ["Honey", "Rocks", "Paper"], 0, "Bears love honey in lots of stories, and real bears like it too."],
    ["A new child at school has nobody to play with. What could you do?", ["Invite them to join your game", "Ignore them", "Tell them to go away"], 0, "Inviting someone in is a wonderful way to make a friend."],
    ["What is it called when bears sleep through the winter?", ["Hibernation", "Vacation", "Celebration"], 0, "Many bears hibernate, sleeping through the cold months."],
    ["Which of these is a good way to calm down when you feel angry?", ["Take slow, deep breaths", "Throw your toys", "Shout at a friend"], 0, "Slow breathing helps your body feel calm."],
    ["What makes a good team?", ["Everyone helps and listens", "One person does everything", "Nobody talks"], 0, "Good teams share the work and listen to each other."]
  ],
  berry: [
    ["What color is a ripe strawberry?", ["Red", "Blue", "Purple"], 0, "Ripe strawberries are bright red."],
    ["Where are the seeds on a strawberry?", ["On the outside", "In a pit in the middle", "It has no seeds"], 0, "Strawberries wear their tiny seeds on the outside."],
    ["What do you use to measure flour for a cake?", ["A measuring cup", "A ruler", "A clock"], 0, "A measuring cup tells you how much flour to use."],
    ["What makes a cake rise in the oven?", ["Baking powder", "Ice cubes", "Salt water"], 0, "Baking powder makes bubbles that help a cake rise."],
    ["Which of these is a berry?", ["A blueberry", "A potato", "A carrot"], 0, "Blueberries are berries; potatoes and carrots are vegetables."],
    ["What should you always do before you start baking?", ["Wash your hands", "Go to sleep", "Paint the oven"], 0, "Clean hands keep food safe."],
    ["What do bees make?", ["Honey", "Milk", "Jam"], 0, "Bees make honey from flower nectar, and they help berries grow."],
    ["Which kitchen tool keeps your hands safe from a hot pan?", ["An oven mitt", "A spoon", "A napkin ring"], 0, "Oven mitts protect your hands from heat."]
  ],
  city: [
    ["Which two colors mix to make purple?", ["Red and blue", "Yellow and green", "White and black"], 0, "Red and blue mix to make purple."],
    ["What do you call the long stage where models walk in a fashion show?", ["The runway", "The hallway", "The driveway"], 0, "Models walk along the runway."],
    ["Which tool does a designer use to sew?", ["A needle and thread", "A hammer", "A paintbrush"], 0, "Needle and thread join pieces of fabric together."],
    ["Which two colors mix to make green?", ["Blue and yellow", "Red and white", "Pink and black"], 0, "Blue and yellow make green."],
    ["What do you wear on your feet?", ["Shoes", "Earrings", "A scarf"], 0, "Shoes go on your feet."],
    ["Which fabric is soft and comes from sheep?", ["Wool", "Plastic", "Metal"], 0, "Wool is soft fabric made from sheep's fleece."],
    ["Which two colors mix to make orange?", ["Red and yellow", "Blue and green", "Purple and white"], 0, "Red and yellow make orange."],
    ["What do you call a sparkly jewel worn on the head?", ["A tiara", "A boot", "A belt"], 0, "A tiara is a small crown with sparkles."]
  ],
  bridge: [
    ["Which land has the pink fluffy unicorns?", ["Cloud Meadow", "Berry Patch Village", "Starlight Fashion City"], 0, "The pink fluffy unicorns live in Cloud Meadow."],
    ["Who runs the Berry Patch bakery?", ["Poppy Berrybake", "Stella Starshine", "Hugsley"], 0, "Poppy Berrybake runs the bakery with Pudding the hedgehog."],
    ["Which bear cub is a little shy but very brave?", ["Brave Bramble", "Giggles", "Dreamy"], 0, "Brave Bramble is shy but brave."],
    ["What is the name of the fashion designer doll?", ["Stella Starshine", "Coco Glitterpin", "Princess Puffcloud"], 0, "Stella Starshine designs outfits from moonbeams and ribbon."],
    ["What color is the Heart Gem from Cuddle Cub Forest?", ["Green", "Red", "Violet"], 0, "The forest gave you the Green Heart Gem."],
    ["What animal is Pudding?", ["A hedgehog", "A kitten", "A puppy"], 0, "Pudding is Poppy's hedgehog helper."],
    ["What happens when sunlight shines through raindrops?", ["A rainbow appears", "It snows", "It gets dark"], 0, "Sunlight and raindrops make a rainbow."],
    ["What does Coco Glitterpin have a hundred of?", ["Sparkly clips", "Cupcakes", "Unicorns"], 0, "Coco has a hundred sparkly clips."]
  ]
};

// Maze themes: what you walk through and what is at the end.
var MAZE_THEMES = {
  cloud: {size: 4, place: "a maze of puffy cloud walls", step: "You bounce", end: "a glowing pink light"},
  forest: {size: 4, place: "a maze of whispering trees", step: "You tiptoe", end: "a nest of soft moss"},
  berry: {size: 5, place: "a maze of tall berry hedges", step: "You hop", end: "the last basket of berries"},
  city: {size: 5, place: "a maze of shining mirrors", step: "You twirl", end: "the costume rack"},
  bridge: {size: 5, place: "a maze inside the grey storm cloud", step: "You float", end: "the warm heart of the cloud"}
};

// The three original songs. Words and music written for this game.
var SONGS = [
  {id: "unicorn", title: "Cloud Pony Parade", tune: "song_unicorn",
   words: ["Up on the meadow where the soft clouds grow,", "the pink ponies gather in a sparkly row.", "Swish goes a tail and a mane of candy floss,", "hop over raindrops, every pony is a boss!",
     "Chorus: Prance, prance, cloud pony prance,", "shake out the sunshine, come and join the dance!", "Twirl, twirl, under skies so blue,", "a rainbow is waiting for me and for you.",
     "Twinkle the foal gives a sneeze, achoo,", "glitter goes flying and it lands on you!", "Laugh with the herd as we gallop on high,", "painting pink ribbons all across the sky.",
     "Chorus: Prance, prance, cloud pony prance,", "shake out the sunshine, come and join the dance!"]},
  {id: "jelly", title: "Jelly Bear Bounce", tune: "song_jelly",
   words: ["Squishy and wiggly, round and small,", "jelly bears bounce off the candy wall.", "Red one, green one, orange and lime,", "everybody bounces at the same time!",
     "Chorus: Boing, boing, jelly bear bounce,", "jump up high, every jump will count!", "Wiggle to the left and wiggle to the right,", "jelly bears bouncing all day and night.",
     "Hugsley the cub wants to bounce along,", "Giggles is laughing and singing the song.", "Hold hands, friends, make a jelly bear ring,", "bounce in a circle, everybody sing!",
     "Chorus: Boing, boing, jelly bear bounce,", "jump up high, every jump will count!"]},
  {id: "runway", title: "Runway Starshine", tune: "song_runway",
   words: ["Lights in the city are twinkling bright,", "Stella is sewing with moonbeams tonight.", "Ribbons and buttons and a velvet bow,", "everyone is ready for the starlight show!",
     "Chorus: Step, step, down the runway,", "be who you are in your own fun way!", "Shine, shine, like a shooting star,", "the best thing to wear is the you that you are.",
     "Coco has clips in a sparkly row,", "she swirls up your hair and then off you go.", "Spin at the end and give a little wave,", "kindness is the style that we all can save.",
     "Chorus: Step, step, down the runway,", "be who you are in your own fun way!"]}
];

// Dress-Up Studio: pieces have a style and colors; themes say what fits.
var DRESS_UP = {
  slots: [
    {id: "outfit", name: "outfit", items: [
      ["a pink ballgown with layers of tulle", ["ball"], "pink"], ["a sunny yellow sundress with daisies", ["picnic", "beach"], "yellow"],
      ["a purple sparkly jumpsuit", ["party"], "purple"], ["a blue swimsuit with a ruffle skirt", ["beach"], "blue"],
      ["a mint green tea dress with lace", ["picnic", "ball"], "green"], ["a silver star-print party dress", ["party", "ball"], "silver"]]},
    {id: "shoes", name: "shoes", items: [
      ["glass slippers that sparkle", ["ball"], "silver"], ["pink jelly sandals", ["beach", "picnic"], "pink"],
      ["purple light-up sneakers", ["party", "picnic"], "purple"], ["white ballet flats with bows", ["ball", "picnic"], "white"],
      ["yellow flip-flops", ["beach"], "yellow"]]},
    {id: "hair", name: "hairstyle", items: [
      ["a high ponytail with a big bow", ["party", "picnic"], "pink"], ["long curls with a flower crown", ["picnic", "ball"], "green"],
      ["an elegant bun with a tiara", ["ball"], "silver"], ["two braids with beach beads", ["beach"], "blue"],
      ["space buns with glitter clips", ["party"], "purple"]]},
    {id: "accessory", name: "accessory", items: [
      ["a heart-shaped handbag", ["party", "ball"], "pink"], ["a straw sun hat", ["beach", "picnic"], "yellow"],
      ["a rainbow scarf", ["picnic", "party"], "rainbow"], ["a pearl necklace", ["ball"], "white"],
      ["star-shaped sunglasses", ["beach", "party"], "purple"]]}
  ],
  themes: {
    ball: "the Royal Moonlight Ball", picnic: "a Berry Patch picnic", beach: "a day at Sparkle Beach", party: "a Cloud Meadow dance party"
  }
};

// Help pages, shown inside the app.
var MANUAL = [
  ["How to play", "Pink Rainbows Fantasy works like Thunder Ridge Heroes. First choose who is playing: your name, a new player, or a guest. On the menu, choose Start the story. Grandmother Willowbelle tells the opening of her fairy tale, the story begins, and you choose your Heart Charm: Kindness, Courage or Imagination. Then the story leads you through five lands. Each land starts with a page of the fairy tale and the land's story, then three activities, one after another: trivia, a maze and a teamwork challenge. After each activity you see your stars and choose Go on with the story, or Play again. If an activity goes wrong, choose Try again, or Go on anyway. When all three are done, the land is complete and you win its Heart Gem. After the fifth land, the ending pages bring back the rainbow. Choose Menu or press Escape at any time; Continue the story brings you back to exactly where you were. Play any mini game lets you play every game from the story and the Fun Corner as often as you like."],
  ["Keys and screen readers", "Every screen has a title, a row of pictures and its own color, like Thunder Ridge Heroes. Tab and Shift Tab move between the words and the choices. Enter or Space chooses. Number keys 1 to 9 and 0 pick choices 1 to 10. Below the choices is the button bar: Hear again (R), Menu (Escape), Help (F1) and Settings. R plays the sound again and moves back to the words. Escape goes back to the menu. F1 opens this help. F2 turns reading aloud on or off, F3 turns sound effects on or off, and F4 turns music on or off. Control Q quits on Linux. After every choice, the new words get the focus, so your screen reader reads them right away. The game works with Orca and Linda on Linux, NVDA, JAWS and Narrator on Windows, and TalkBack on Android. Read aloud is for players without a screen reader: it reads the words and then every choice with its number. The first time the game starts on Windows or a phone, it asks whether you use a screen reader. On Linux, read aloud starts on by itself only when no screen reader is running. Settings also has a timer for the question games, for a real challenge, plus large text and high contrast colors."],
  ["Sounds and music", "Little sound effects play when you choose, win a star, step in a maze or bump into a wall. You can turn them off or change their volume in Settings. The Song Room and the Dance Party play the three songs written for this game: Cloud Pony Parade, Jelly Bear Bounce and Runway Starshine. The words appear on the screen as the music plays. You can also add your own songs: on Linux, put music files in the folder Music, Pink Rainbows Fantasy, in your home folder; on Windows and Android, choose Add my own song in the Song Room. Songs you add stay on your device and are only played for you."],
  ["Signing in and saving", "The game starts by asking who is playing. Pick your name, make a new player, or play as a guest. A password is optional; it keeps brothers, sisters and friends from playing on your story. With a player, your story, stars, level and closet save by themselves after every step. A guest's game is not saved. To change player, choose Switch player on the menu."],
  ["Trivia", "Each land asks five questions from its own set. Choose the answer you think is right. You always hear the right answer and a fun fact. Answer at least three correctly to pass; if you get fewer, you can try again with new questions. Every correct answer earns a star."],
  ["Mazes", "You start in the top left corner, at row 1, column 1. The way out is in the bottom right corner. At every step the game tells you where you are and which ways are open: north is up, south is down, east is right and west is left. Choose a direction to walk. A dead end is announced, so you can turn back. Finding the shortest way earns the most stars. Every maze is new each time."],
  ["Teamwork challenges", "In teamwork challenges you help your friends work together. Sometimes you choose the right friend for each job by listening to what each one is good at. Sometimes you put steps in the right order, share things out fairly, or choose the kind thing to say. A wrong choice is never a disaster: your friends explain what would work better, and you try again. Getting it right the first time earns the most stars."],
  ["The Fun Corner", "The Fun Corner has activities you can play any time: the Dress-Up Studio, the Unicorn Spa, the Berry Bake-Off, the Dance Party, Sticker Pairs, the Tea Party Planner, the Song Room, and every trivia, maze and teamwork challenge from the story. In the Dress-Up Studio, pick an outfit, shoes, hairstyle and accessory for a party theme; outfits that suit the theme and colors that match earn more stars, and you can save your favorite looks in your closet."],
  ["Stars and My scores", "Most activities give one to three stars. Your best result in each activity is saved when you are signed in. Choose My scores to hear all your best stars, your Heart Gems and your saved outfits."]
];

// ---------- Levels: ages 4 and up, and grown-ups ----------
var LEVELS = {
  little: {name: "Little Star", ages: "ages 4 to 6", about: "two choices per question, short story text, small mazes and gentle puzzles. A grown-up can read along."},
  explorer: {name: "Explorer", ages: "ages 7 to 12", about: "the full story, three choices per question, and medium mazes and puzzles."},
  grownup: {name: "Grown-up Challenge", ages: "teens and adults", about: "real science, nature and fashion history trivia, big mazes, long dances and tricky logic puzzles."}
};

// Short story text for Little Star players.
STORY.shortIntro = "The Rainbow Bridge lost its colors in a storm! Five Heart Gems can bring them back. Let's find them with our friends: the pink fluffy unicorns, the bear cubs, Poppy the baker and Stella the designer.";
CHAPTERS[0].short = "Up on the clouds live the pink fluffy unicorns. Princess Puffcloud and baby Twinkle need your help to find the Pink Heart Gem.";
CHAPTERS[1].short = "In the forest live the bear cubs: Hugsley, Giggles, Bramble and Dreamy. Let's help them build a bridge and find the Green Heart Gem.";
CHAPTERS[2].short = "Poppy the baker and Pudding the hedgehog lost their berries. Let's pick berries, bake a cake and find the Red Heart Gem.";
CHAPTERS[3].short = "Stella the designer is getting ready for a big fashion show. Let's help backstage and find the Violet Heart Gem.";
CHAPTERS[4].short = "Grumble Cloud is sad and grey, and he has the last gem. Let's be kind to him and find the Gold Heart Gem.";

// Little Star questions: two choices, simple words.
var TRIVIA_LITTLE = {
  cloud: [
    ["What color is Princess Puffcloud?", ["Pink", "Green"], 0, "Princess Puffcloud is pink and fluffy."],
    ["How many horns does a unicorn have?", ["One", "Three"], 0, "A unicorn has one horn."],
    ["The sun shines after the rain. What can you see in the sky?", ["A rainbow", "A shoe"], 0, "Sun and rain make a rainbow."],
    ["What sound does a horse make?", ["Neigh", "Moo"], 0, "Horses say neigh. Cows say moo."],
    ["Which one can fly in the sky?", ["A bird", "A fish"], 0, "Birds fly. Fish swim."],
    ["What is a baby horse called?", ["A foal", "A puppy"], 0, "A baby horse is a foal, like Twinkle."]
  ],
  forest: [
    ["Your friend is sad. What can you do?", ["Give a hug", "Laugh at them"], 0, "A hug helps a sad friend feel better."],
    ["What do bears love to eat?", ["Honey", "Shoes"], 0, "Bears love honey."],
    ["Someone helps you. What do you say?", ["Thank you", "Go away"], 0, "We say thank you."],
    ["Sharing your toys is...", ["Kind", "Mean"], 0, "Sharing is kind."],
    ["Where do bears live?", ["In the forest", "In a teacup"], 0, "Bears live in the forest."],
    ["Which face shows happy?", ["A smile", "A frown"], 0, "A smile means happy."]
  ],
  berry: [
    ["What color is a strawberry?", ["Red", "Blue"], 0, "Strawberries are red."],
    ["Where do we bake a cake?", ["In the oven", "In the bathtub"], 0, "Cakes bake in the oven."],
    ["Before we eat, we wash our...", ["Hands", "Shoes"], 0, "We wash our hands before we eat."],
    ["Which one is a fruit?", ["An apple", "A rock"], 0, "An apple is a fruit."],
    ["The oven is hot. Should you touch it?", ["No, ask a grown-up", "Yes"], 0, "Never touch a hot oven. Ask a grown-up."],
    ["Poppy has one, two, three strawberries. How many?", ["Three", "Five"], 0, "One, two, three. Three strawberries!"]
  ],
  city: [
    ["What do you wear on your feet?", ["Shoes", "A hat"], 0, "Shoes go on your feet."],
    ["Which one is a color?", ["Purple", "Spoon"], 0, "Purple is a color."],
    ["Where does a crown go?", ["On your head", "On your foot"], 0, "A crown goes on your head."],
    ["What do you use to brush your hair?", ["A hairbrush", "A fork"], 0, "We brush hair with a hairbrush."],
    ["What do you see in a mirror?", ["Yourself", "A cat"], 0, "A mirror shows you yourself."],
    ["Which one is something you wear?", ["A dress", "A carrot"], 0, "A dress is something you wear."]
  ],
  bridge: [
    ["How many Heart Gems do we need?", ["Five", "One hundred"], 0, "We need five Heart Gems."],
    ["Who is the pink unicorn?", ["Princess Puffcloud", "Pudding"], 0, "Princess Puffcloud is the pink unicorn."],
    ["What does Grumble Cloud want?", ["Friends to play with", "More rain"], 0, "Grumble Cloud wants friends."],
    ["What animal is Pudding?", ["A hedgehog", "A dragon"], 0, "Pudding is a little hedgehog."],
    ["What is Hugsley good at?", ["Hugs", "Haircuts"], 0, "Hugsley gives the best hugs."],
    ["A rainbow has many...", ["Colors", "Wheels"], 0, "A rainbow has many colors."]
  ]
};

// Grown-up Challenge questions: real facts, four choices.
var TRIVIA_GROWNUP = {
  cloud: [
    ["Seen from above, for example from an airplane, what shape can a rainbow be?", ["A full circle", "A square", "A straight line", "A spiral"], 0, "The ground usually hides the bottom half, but from above a rainbow can be a full circle."],
    ["About how many degrees from the point directly opposite the sun does the main rainbow appear?", ["42", "10", "90", "180"], 0, "The main bow sits about 42 degrees from the antisolar point."],
    ["In a double rainbow, how are the colors of the second, fainter bow arranged?", ["In reverse order", "In the same order", "All white", "All red"], 0, "An extra reflection inside the drops flips the order in the secondary bow."],
    ["Which country has the unicorn as its national animal?", ["Scotland", "France", "Japan", "Brazil"], 0, "The unicorn is Scotland's national animal."],
    ["What is a bow that forms in fog, with tiny water droplets, usually like?", ["Almost white", "Bright purple", "Black", "Square"], 0, "Tiny fog droplets blur the colors, making a pale fogbow."],
    ["Which scientist first named seven colors in the rainbow?", ["Isaac Newton", "Charles Darwin", "Marie Curie", "Galileo Galilei"], 0, "Newton chose seven colors, adding orange and indigo."]
  ],
  forest: [
    ["What is empathy?", ["Understanding and sharing another person's feelings", "Feeling sorry for yourself", "Agreeing with everyone", "Never showing feelings"], 0, "Empathy means understanding and sharing someone else's feelings."],
    ["Which hormone is often nicknamed the cuddle hormone?", ["Oxytocin", "Adrenaline", "Insulin", "Melatonin"], 0, "Oxytocin is linked to bonding and hugs."],
    ["What color is a polar bear's skin under its fur?", ["Black", "White", "Pink", "Yellow"], 0, "Polar bears have black skin under see-through fur."],
    ["How many species of bear live in the world today?", ["Eight", "Three", "Fifteen", "Twenty-two"], 0, "There are eight bear species."],
    ["What makes up almost all of a giant panda's diet?", ["Bamboo", "Fish", "Honey", "Berries"], 0, "Bamboo makes up about 99 percent of what pandas eat."],
    ["In active listening, what is a good thing to do?", ["Repeat back what you heard in your own words", "Plan your answer while they talk", "Look at your phone", "Change the subject"], 0, "Reflecting back shows you really heard them."]
  ],
  berry: [
    ["Botanically speaking, which of these is a true berry?", ["Banana", "Strawberry", "Raspberry", "Blackberry"], 0, "Botanically a banana is a berry, while a strawberry is not."],
    ["Which country grows the most strawberries in the world?", ["China", "France", "Canada", "Egypt"], 0, "China is by far the largest strawberry grower."],
    ["About how many seeds does an average strawberry have on its outside?", ["About 200", "About 20", "About 2,000", "Exactly 50"], 0, "A strawberry carries around 200 seeds."],
    ["Baking soda needs which of these to make a cake rise?", ["An acid, such as buttermilk", "Extra salt", "Cold water only", "Nothing at all"], 0, "Baking soda reacts with an acid to make bubbles of gas."],
    ["Which reaction gives bread crusts and cookies their brown color and toasty flavor?", ["The Maillard reaction", "Photosynthesis", "Rusting", "Fermentation only"], 0, "The Maillard reaction between sugars and proteins browns baked food."],
    ["Most baking flour is ground from which grain?", ["Wheat", "Rice", "Corn", "Oats"], 0, "Wheat flour is the most common baking flour."]
  ],
  city: [
    ["On a traditional painter's color wheel, what is the complementary color of purple?", ["Yellow", "Blue", "Red", "Pink"], 0, "Purple and yellow sit opposite each other."],
    ["Silk is made by the caterpillars of which insect?", ["A moth", "A butterfly", "A bee", "A beetle"], 0, "Silkworms are the caterpillars of the silk moth."],
    ["Which designer made the little black dress famous in 1926?", ["Coco Chanel", "Christian Dior", "Coco Glitterpin", "Levi Strauss"], 0, "Coco Chanel's little black dress appeared in 1926."],
    ["The word denim comes from serge de Nîmes. Which country is Nîmes in?", ["France", "Italy", "Spain", "Belgium"], 0, "Nîmes is a city in southern France."],
    ["What does the French phrase haute couture mean?", ["High sewing", "Hot clothes", "Tall hats", "Fast fashion"], 0, "Haute couture means high sewing, or high dressmaking."],
    ["What are the three primary colors in traditional painting?", ["Red, yellow and blue", "Red, green and blue", "Pink, purple and white", "Black, white and grey"], 0, "Painters traditionally mix everything from red, yellow and blue."]
  ],
  bridge: [
    ["When light splits into colors in a raindrop, what is this spreading of colors called?", ["Dispersion", "Evaporation", "Erosion", "Magnetism"], 0, "Different colors bend by different amounts: dispersion."],
    ["Which color sits between blue and violet in Newton's rainbow?", ["Indigo", "Teal", "Magenta", "Turquoise"], 0, "Indigo sits between blue and violet."],
    ["Why did Grumble Cloud take the colors?", ["Nobody ever invited him to play", "He wanted to sell them", "He was lost", "He liked grey best"], 0, "He felt left out, and kindness fixed it."],
    ["Which land's teamwork challenge was building a bridge over Wobbly Creek?", ["Cuddle Cub Forest", "Cloud Meadow", "Berry Patch Village", "Starlight Fashion City"], 0, "The cubs built the Hug Bridge in Cuddle Cub Forest."],
    ["About how fast does light travel?", ["About 300,000 kilometers per second", "About 300 kilometers per hour", "About the speed of sound", "About 3 kilometers per second"], 0, "Light travels nearly 300,000 kilometers every second."],
    ["Which gas makes up most of the air we breathe?", ["Nitrogen", "Oxygen", "Carbon dioxide", "Helium"], 0, "About 78 percent of air is nitrogen."]
  ]
};

MANUAL.splice(1, 0, ["The fairy tale", "Pink Rainbows Fantasy has a fairy tale woven through the story: The Tale of the Rainbow Hearts, told by Grandmother Willowbelle, the old wishing willow at the edge of Cloud Meadow. When you begin the adventure, she tells how the Rainbow Bridge was first made from five Heart Gems, and why Grumble Cloud was lonely. Choose Next page to go on, Previous page to go back, or Skip the fairy tale to start playing straight away. Before each land she tells one more page, and after the rainbow comes back, choose Hear how the tale ends. In any land, choose Hear the tale so far to read every page you have heard. Each level has its own telling: short and simple for Little Star, the full tale for Explorer, and a richer telling for Grown-up Challenge."]);
MANUAL.splice(1, 0, ["Ages and levels", "Pink Rainbows Fantasy is for ages 4 and up, and for grown-ups too. Choose a level in Settings. Little Star, for ages 4 to 6, uses short story text, two choices per question, small mazes and gentle puzzles; a grown-up can read along. Explorer, for ages 7 to 12, is the full story with three choices. Grown-up Challenge, for teens and adults, has real science, nature and fashion history trivia with four choices, big mazes, long dances, more stickers, harder recipes and four-guest seating puzzles. Each player keeps their own level, so a whole family can play, each at the right challenge. You can change level at any time."]);
