# Baby Hanuman: the whole story

Six worlds, five levels each, one cutscene at the end of every world.
All six worlds are built and playable.

## The idea in one paragraph

A hungry child sees the rising sun, takes it for a ripe fruit, and jumps. That
one leap costs him a broken jaw, stops the breath of the whole world, wins him
the gifts of the gods, and gets him into so much trouble that the sages make him
forget his own strength. The game follows that leap from the ground up, and ends
with a small boy who has everything he needs and does not know it yet.

**What the game is about:** strength is easy for him. Learning what it is for
takes six worlds.

## Where it comes from

The spine is the childhood of Hanuman as told in the Valmiki Ramayana (Kishkindha
Kanda 66 and Uttara Kanda 35 and 36) and retold ever since. The versions differ,
so this table says what we take and what we made up.

| World | From tradition | Invented for the game |
|---|---|---|
| 1 | Son of Anjana and Kesari, blessed by Vayu; hungry for the sun | The langur elder, the Sun-Mango, the temple door |
| 2 | The leap at the sun, Rahu's complaint, Indra's thunderbolt | Cloud roads and kite-riding |
| 3 | Vayu carries his son to a cave and withholds the wind; every creature chokes | The dream-walk, and the Stillness as a foe |
| 4 | Brahma revives him; the gods give boons; he is named for his jaw | Each boon as a playful trial; Airavata as a sparring partner |
| 5 | He pesters the hermits; they curse him to forget his power until reminded | Losing one ability per level; the boss |
| 6 | Surya teaches him as he keeps pace with the chariot, facing the sun; the fee is to serve Sugriva | The lessons as levels |

Two rules follow from this being a story people hold sacred:

- **Gods are never enemies.** Bosses are tests, sparring partners or his own faults.
  Indra strikes once, in a cutscene. The player never fights a god, and a bested
  opponent bows. Rahu is the one true foe, and he only flees.
- **Nobody calls him Hanuman until World 4.** He earns the name with his jaw
  (*hanu*). Until then he is **Maruti**, the wind's son, or "little one". Only
  the title and the narrator know better.

## How the game tells it to a child

Nobody playing is expected to know the story. `src/tales.js` holds 31 painted scenes:

- **An opening** before level 1: who he is, his mother and two fathers, and why he looks at the sun.
- **An intro to each world**, before its first level. It also says plainly what the film before it showed.
- **One page before every other level**: where he is, who he is about to meet, and why.
- **An ending** after the last film: Rama, Sita, Jambavan's reminder, and the leap over the sea.

A scene plays the first time its level is opened. The book on the title screen reads a
world's story again, as far as the player has come, films included.

Rules for the words: short sentences, one idea to a page, every name explained and said
aloud ("Vayu (VAH-yoo), the god of the wind") the first time. Sad things are told gently and
never left unanswered: Indra says sorry, and the hermits' spell is to keep people safe.

The gifts in World 4 follow Uttara Kanda 36: Varuna's waters, Yama's freedom from illness,
Vishvakarma's weapons, Kubera's mace, Indra's thunderbolt. That chapter also has the
hermits' curse, which ends when he is reminded, and the lessons with the sun. Jambavan's
reminder is in Kishkindha Kanda 66. The fee, to look after Sugriva, comes from later tellings.

## The people

- **Maruti / Hanuman.** About five. Kind, hungry, honest, and never still. He
  asks questions the way other children throw stones.
- **Anjana**, his mother. Calm and funny. Once a being of heaven, now happiest here.
- **Kesari**, his father on earth. A big vanara chief of few words.
- **Vayu**, the wind, his father in heaven. Never seen, always felt: updrafts are
  his hands. When he goes silent, the player should miss him.
- **The langur elder.** Keeper of the temple door. Too old to be impressed.
- **Surya**, the sun. A busy teacher with no patience for excuses.
- **Rahu**, the shadow who swallows suns. Vain, and scared of a toddler.

---

## World 1: Kishkindha, the fruit in the sky  (playable)

Maruti wakes hungry. The elder's door is said to hide a mango that glows like the
sun, so he sets off through the jungle he was born in.

| Level | Place | What it teaches |
|---|---|---|
| 1. The First Leap | Dawn clearing to temple steps | Run, leap, gada, dash, vines, boulders |
| 2. Lotus Lake | Open water at morning | Bud-springs and drifting pads |
| 3. The Great Banyan | Straight up a colossal tree at dusk | Climbing on Vayu's updrafts |
| 4. The Sunken Temple | Dark halls under the roots | Finding the way by diya light |
| 5. The Elder's Court | Golden towers | Everything so far, then the elder |

**Boss, the langur elder.** Leap his ground waves, bat back his mangoes. He bows.

### Cutscene 1: "Not that one"

1. *Inside the door.* Maruti sits with the glowing mango, one bite gone.
   **Maruti:** "It is very good. But it is not the one."
   **Elder:** "Which one, little one?"
   **Maruti:** "The big one. It was in the sky this morning."
2. *The temple roof, before dawn.* The two sit side by side.
   **Elder:** "I have watched that fruit for ninety years. Nobody has ever picked it."
   **Maruti:** "Did anybody jump?"
   **Elder:** "...No. I do not believe anybody jumped."
3. *Sunrise.* The wind lifts the edge of his dhoti. He is already gone.
   **Narrator:** "His mother had told him the wind was his father. That morning, for
   the first time, he leaned on it."

---

## World 2: The Sky Road, the leap at the sun  (playable)

There is no ground. Every platform is cloud, kite, bird or falling star, and the
sun grows larger behind each level.

| Level | Place | New idea |
|---|---|---|
| 1. Above the Mist | First clouds | Clouds that thin while you stand on them |
| 2. The Goose Road | Migrating bar-headed geese | Riding moving backs, changing birds |
| 3. Monsoon Wall | A storm front | Lightning that marks its spot before it lands |
| 4. The Star Fields | Edge of the night | Low gravity, long glides |
| 5. The Shadow | The sun's doorstep | The light goes out in slow bites |

**Boss, Rahu**, the head with no body, who has come for his appointed eclipse and
finds a child in the way. He darkens the arena by biting the sun. Hit him while he
chews. He runs to Indra, crying.

### Cutscene 2: "The thunderbolt"

1. *Before the sun.* Maruti floats, arms wide, too happy to be hot.
   **Maruti:** "You are bigger than you looked."
   **Surya**, amused: "So are you."
2. *Rahu at Indra's feet.*
   **Rahu:** "You promised me the sun! There is a *monkey* eating it!"
3. *Indra on Airavata.* We see worry on his face, not anger.
   **Indra:** "If the sun goes out, everything ends. Forgive me, child."
4. *White.* One frame, no sound.
5. *Falling.* The long fall past every place the player climbed, in reverse. A small
   shape lands on the mountain. The wind stops.
   **Narrator:** "The wind had one son on that mountain. It lay down beside him, and
   would not get up."

---

## World 3: The Breathless World, when the wind stopped  (playable)

Vayu has carried the child into a cave and shut the world out. Nothing moves:
leaves hang where they fell, waterfalls stand like glass. Maruti is dreaming, and
in the dream he walks this silent world looking for his father.

Music drops to a single tanpura. A **breath meter** replaces prana, refilled by
small winds he sets free.

| Level | Place | New idea |
|---|---|---|
| 1. The Cave Mouth | Frozen waterfall | Breath, and finding trapped breezes |
| 2. Leaves That Do Not Fall | Silent forest | Climbing things frozen in mid-air |
| 3. The Hushed Village | Homes, a stopped festival | Creatures that wake when given a breath |
| 4. The Still Sea | A wave halted at its crest | Running the wave before it remembers to break |
| 5. The Bottom of the Breath | The dark behind the cave | Everything goes quiet, even his footsteps |

**Boss, the Stillness.** It has no face and does not attack. It slows him. It is
beaten by giving away the breath he has gathered, not by the gada.

### Cutscene 3: "Breathe"

1. *The cave.* The wind curls round a sleeping child. The gods stand at the
   entrance, and for once they are the ones asking.
   **Brahma:** "Vayu. They are dying out there."
   **Vayu**, a voice only: "So was he."
2. *Brahma kneels and lays a hand on the boy.* No speech.
3. *One breath.* His chest rises. We cut to each place from this world as it moves
   again: the leaf lands, the wave breaks, the village drum finishes its beat.
4. **Maruti**, thickly, holding his chin: "Father? My face hurts."
   *And every tree in Kishkindha bends at once.*

---

## World 4: The Hall of Boons, the gifts of the gods  (playable)

The gods owe the wind an apology and give it to his son. Each gift must be tried on,
and he tries things on the way a child does, at full speed. This is the bright, funny
world, where the player feels strongest.

| Level | Host | Boon |
|---|---|---|
| 1. The River Court | Varuna | Water cannot harm him: run on it, swim in it |
| 2. The House of Lamps | Yama | One second chance per level, and a very polite tour |
| 3. The Maker's Forge | Vishvakarma | No made weapon can hurt him; machines become toys |
| 4. The Treasury | Kubera | The great gada: heavier swings, breakable floors |
| 5. The Rainbow Gate | Indra | Thunder does him no harm |

**Boss, Airavata**, Indra's white elephant, sent to play and not to fight. The arena
is a cloud, and the winner is whoever gets the other off it.

### Cutscene 4: "A name"

1. *The assembly of the gods.* He is far too small for the seat they gave him.
   **Brahma:** "No weapon of mine will end you."
   **Surya:** "A hundredth part of my light. And when you are ready, lessons."
2. *Indra comes last, and comes down to the boy's height.*
   **Indra:** "I broke your jaw. I cannot unbreak it. But I can make sure nobody
   forgets who took my thunderbolt on the chin. *Hanuman.*"
3. *He tries it out.* "Ha-nu-man." He grins, a little crooked, as he will from now on.
   *The title of the game appears for the first time inside the story.*
4. *Home.* Anjana runs. He holds up a gada twice his size.
   **Anjana:** "What did they give you?"
   **Hanuman:** "Everything!"
   *She laughs. Then, over his shoulder, we see that she is worried.*

---

## World 5: The Hermits' Grove, too much strength  (playable)

He has every power there is and is five years old. He does not mean harm. He borrows
the sages' water pots, unties their goats, uproots a tree to see its feet. The
levels start loud and fun, and the player is invited to break things. The damage
stays: whatever is broken in one level is still broken in the next.

Then the sages speak, and he loses one power per level.

| Level | Place | What is taken |
|---|---|---|
| 1. The Quiet Ashram | A place that was quiet | Nothing yet. A mischief counter climbs |
| 2. The Broken Dam | The river, loose | The boons of the gods |
| 3. The Long Walk Back | The same grove, on foot | Updrafts and high leaps |
| 4. Carrying Water | Every pot he spilled | The dash. He repairs what he broke |
| 5. The Mirror Pool | Night, alone | The gada |

**Boss, his own reflection**, which still has all his powers. It cannot be beaten by
force, because he has none left. It copies him, so he must sit down. It sits, and
the water goes still.

### Cutscene 5: "Until someone reminds you"

1. *The sages in a half-circle.* They are tired and not cruel.
   **Eldest sage:** "Child, you do not know how strong you are. So: you shall not
   know how strong you are."
2. *It leaves him gently, like a word on the tip of the tongue.*
   **Hanuman:** "I had something. Just now. What was it?"
3. *Anjana asks what every parent would.*
   **Anjana:** "For ever?"
   **Eldest sage:** "Until someone who loves him reminds him, on the day it is needed."
4. *Walking home, his hand in hers.*
   **Hanuman:** "Am I still me?"
   **Anjana:** "You mended nineteen water pots today without being told. You are more
   you than you were yesterday."

---

## World 6: The Sun's School, the backward flight  (playable)

He goes back to the sun, this time to ask. Surya cannot stop his chariot for one
pupil, so the pupil must keep up, facing his teacher, moving backwards across the
whole sky. **The screen scrolls right to left.** The player sees where he has been
and has to learn where he is going.

He has what he learned for himself: the leap, the glide, the step on the air. What the
gods gave him stays forgotten, because a gift can be taken back and a lesson cannot. The levels are
the hardest in the game, and by now the player is good enough.

| Level | Time of day | Lesson |
|---|---|---|
| 1. First Light | Dawn over the eastern sea | Attention: the path is shown once, then hidden |
| 2. Mid-Morning | The plains | Speech: platforms appear to the beat of a chant |
| 3. Noon | High desert air | Endurance: no shade, no checkpoints, short |
| 4. The Long Afternoon | The western ghats | Humility: carry someone slower than you |
| 5. Evening | The last ridge | Everything, once, without a mistake counter |

**Boss, the examination.** Surya asks. The arena replays one short piece from each
world, and the answer is always the thing that world taught.

### Cutscene 6: "The fee"

1. *Sunset. The chariot slows for the first time.*
   **Surya:** "You have learned it all, and you did it walking backwards. Go home."
   **Hanuman:** "I have not paid you."
   **Surya:** "Watching you was the payment."
   **Hanuman:** "That is not how it works."
2. *Surya laughs, and the clouds go gold.*
   **Surya:** "Then look after my son. Sugriva. He will need a friend more than he
   will need a king's crown."
3. *Kishkindha again, the first clearing.* The same shrine, the same slab. He is
   taller. The elder is asleep by the door with a mango in his lap.
4. *After the credits.* Years later: a grown figure sits apart on a southern shore,
   looking at an ocean no one can cross. An old bear sits down beside him.
   **Jambavan:** "Why are you so quiet, son of the wind? Have you forgotten?"
   *The sea goes still. The wind picks up. Cut to black on the sound of one breath in.*

---

## Threads to keep across worlds

- **The mango.** Sweet and small in World 1; offered to a hungry sage in World 5;
  asleep in the elder's lap at the end. It was always enough.
- **The wind.** Helps in 1, carries in 2, is gone in 3, bows the trees at the end of
  3, is lost again in 5, and is one breath in the last shot.
- **The jaw.** His portrait changes after World 2 and never changes back.
- **"Did anybody jump?"** The elder repeats it, about someone else, in World 6.

## Build order

1. World 1, five levels and cutscene 1. *Done.*
2. World 2. *Done.*
3. World 3. *Done.*
4. World 4. *Done.*
5. World 5. *Done.*
6. World 6. *Done.*
