#!/usr/bin/env python3
"""Write the Muse briefs (docs/cutscene-2..6/PROMPTS.md and docs/MUSE-QUEUE.md).

    python3 tools/make_briefs.py

Character descriptions live here once, so every prompt describes them the same way.
"""
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent / 'docs'
LOOK="Painterly 2D storybook animation, soft visible brushwork, thin dark-brown outlines, warm volumetric light, distance fading into pale haze, gentle hand-animated movement. Not photorealistic, not 3D. Every figure is dignified and kind. No text, no subtitles, no logos, no watermark, no extra characters, no talking mouth movements, no camera shake. Keep faces and key action out of the bottom quarter of the frame."
BOY="a five year old HUMAN boy with a slim brown furry tail (boy's face, not a monkey's): round cheeks, golden-tan skin, big dark brown eyes, dark brown hair in a topknot tied with red cord, red U-shaped tilak on his forehead, small gold hoop earrings, thin gold necklace, gold armbands, bracelets and anklets, bare chest, bare feet, saffron-orange dhoti with gold trim"
C={
"MARUTI":("Maruti, "+BOY,"cutscene-1/refs/maruti-model-sheet.jpg"),
"HANUMAN":("Hanuman, "+BOY+", his jaw very slightly swollen on his left side so his smile is a little crooked","cutscene-1/refs/maruti-model-sheet.jpg"),
"SURYA":("Surya the sun god, a serene broad-shouldered man with warm copper skin, a trim dark moustache, a tall gold crown, and a great soft disc of light behind his head, wearing red and gold silk, two lotus flowers in his hands","cutscene-2/refs/surya.jpg"),
"INDRA":("Indra, king of the gods, a noble middle-aged king with a tall jewelled gold crown, blue and gold silk robes, a pearl necklace and tired, kind eyes","cutscene-2/refs/indra.jpg"),
"RAHU":("Rahu, a huge floating head with no body, made of dark violet storm-smoke, round and jowly like a sulky toddler, with small tusks, amber eyes, a little gold crown worn crooked, and smoke trailing where a neck would be; vain and comic, not frightening","cutscene-2/refs/rahu.jpg"),
"BRAHMA":("Brahma, a very old god with four calm faces, long white beards, a simple gold crown, white and rose robes","cutscene-3/refs/brahma.jpg"),
"ANJANA":("Anjana, a calm young Indian mother with golden-tan skin, long dark braid with jasmine flowers, leaf-green sari with a gold border, small gold earrings, and a slim brown tail like her son's","cutscene-4/refs/anjana.jpg"),
"SAGE":("the Eldest Sage, a thin old hermit with a white beard to his waist, grey matted hair coiled on his head, ash marks on his forehead, a faded ochre robe and wooden prayer beads","cutscene-5/refs/sage.jpg"),
"ELDER":("the Elder, a large old grey langur monkey with silver-grey fur, a white ruff framing a black face, black hands, and one garland of orange and yellow marigolds","cutscene-1/refs/elder.jpg"),
}
FILMS={
2:dict(title="The thunderbolt",after="Rahu flees at the end of World 2",line="A child finally reaches his mango, and the king of heaven has to stop him.",
 tone="Starts as pure joy and ends in silence. **Nothing violent is shown:** the strike is one white frame, and he falls asleep, not hurt. Indra is worried, never cruel.",
 refs=[("surya.jpg","SURYA","full figure, calm smile, sunrise light"),("indra.jpg","INDRA","full figure, worried eyes, seated on a white elephant with four tusks"),("rahu.jpg","RAHU","front view, sulking")],
 shots=[
 ("You are bigger than you looked",4.8,"EXT. BEFORE THE SUN, MORNING","MARUTI","You are bigger than you looked.",["MARUTI"],"Very wide shot, slow push in. In golden sky high above the clouds, {MARUTI} floats with his arms wide open, tiny against a gigantic round glowing orange sun that fills most of the frame. His hair and dhoti ripple in the warm wind, his golden mace hangs from his hand, and he is completely delighted.","Joy with no fear in it. He is far too happy to be hot."),
 ("So are you",4.8,"EXT. BEFORE THE SUN, MORNING","SURYA","So are you.",["SURYA","MARUTI"],"Medium shot, camera still. Out of the glare of the sun a chariot of light takes shape, and {SURYA} leans down from it, amused, one eyebrow raised, looking at a tiny floating boy with a topknot and a tail seen from behind in the near foreground. Soft rays turn slowly behind the god.","A very busy grown-up who has just been charmed."),
 ("The complaint",4.8,"INT. INDRA'S CLOUD HALL","RAHU","You promised me the sun! There is a monkey eating it!",["RAHU"],"Medium shot, camera still. In a bright hall of white cloud and pearl pillars, {RAHU} bobs up and down in front of the steps of a throne, sulking, cheeks puffed, big smoky tears rolling down. He turns and looks back over where his shoulder would be, scared.","The last laugh of the film. Play him like a child telling tales."),
 ("Forgive me, child",7.2,"EXT. STORM SKY","INDRA","If the sun goes out, everything ends. Forgive me, child.",["INDRA"],"Medium shot, very slow push in on his face. {INDRA} sits on a great white four-tusked elephant among darkening storm clouds. One side of him is lit by the dimming sun. He looks up at something far above him with worry and sorrow, closes his eyes for a moment, and slowly raises a hand in which white light begins to gather.","He does not want to. Hold on his eyes, not on the weapon."),
 ("White",2.4,"EXT. SKY","","",[],"Very wide shot of a huge orange sun behind towering storm clouds. A single silent branch of white light crosses the sky, and the whole picture blooms softly to pure white and stays white.","No impact and no body. End on at least one full second of plain white."),
 ("The long fall",7.2,"EXT. SKY TO EARTH","","",["MARUTI"],"Side view, camera falling with him. The picture clears from white. {MARUTI} falls slowly and gently on his back with his eyes closed, as if asleep, one arm trailing upward, marigold petals and small feathers falling beside him. Behind him pass, one after another, star fields, a dark storm wall, a line of flying white geese, soft morning clouds, then the green misty hills of the jungle rising to meet him.","He looks asleep, not hurt. No wounds, no pain."),
 ("One son",7.2,"EXT. MOUNTAIN MEADOW, GREY LIGHT","","The wind had one son on that mountain.",["MARUTI"],"Very wide shot, slow drift down. A high mountain meadow in soft grey light. {MARUTI} lies curled on his side in long grass as if asleep, very small in the frame. His golden mace rests in the grass nearby. A ring of wind moves through the grass towards him from every side at once, and closes gently round him.","The wind has found him. Tender, not frightening."),
 ("It would not get up",9.6,"EXT. MOUNTAIN MEADOW, GREY LIGHT","","It lay down beside him, and would not get up.",["MARUTI"],"Wide shot, camera completely still. The same mountain meadow with a small sleeping boy curled in the long grass. The grass bends round him in the shape of someone lying down beside him. Then every movement slows and stops: the grass, a falling leaf that hangs in the air, a bird with open wings motionless in the sky. The last four seconds are perfectly still.","Everything stops. The last four seconds must be a frozen picture."),
 ]),
3:dict(title="Breathe",after="the Stillness is gently defeated at the end of World 3",line="The gods come to apologise, and the wind gives the world its breath back.",
 tone="Hushed. Almost nothing moves until shot 5; then everything does.",
 refs=[("brahma.jpg","BRAHMA","full figure, kneeling and standing")],
 shots=[
 ("The cave",7.2,"INT. CAVE, NO TIME OF DAY","","The wind had carried his son into a cave, and every breath in the world went with him.",["MARUTI"],"Wide shot, extremely slow push in. A round stone cave in deep blue shadow. {MARUTI} sleeps curled on a bed of leaves in the middle. Faint pale ribbons of wind circle him slowly like a protective arm. Outside the bright cave mouth, a waterfall hangs frozen in mid-air and nothing moves.","A parent who will not leave the bedside."),
 ("They are dying out there",4.8,"INT. CAVE MOUTH","BRAHMA","Vayu. They are dying out there.",["BRAHMA"],"Medium wide shot, camera still. At the bright mouth of a dark cave stands {BRAHMA}, head slightly bowed, hands joined in respect, with the soft outlines of three other crowned gods waiting behind him in the light. They do not step inside.","For once the gods are the ones asking."),
 ("So was he",4.8,"INT. CAVE","VAYU","So was he.",["MARUTI"],"Close shot, camera still. {MARUTI} sleeps on a bed of leaves in blue shadow. A pale ribbon of wind passes over him and tenderly moves one curl of hair off his forehead, then tightens round him. Dust hangs in the air.","The wind is never shown as a figure. Only the hair and the ribbons move."),
 ("Brahma kneels",7.2,"INT. CAVE","","",["BRAHMA","MARUTI"],"Medium shot, slow push in. {BRAHMA} kneels on the stone floor of a dark blue cave beside a small sleeping boy, and gently lays one old hand on the boy's chest. A soft gold light wakes under his palm and slowly fills the cave. The sleeping child is {MARUTI}.","No speech. A grandfather with a sick child."),
 ("One breath",4.8,"INT. CAVE","","",["MARUTI"],"Close-up, camera still. In warm gold light {MARUTI} lies asleep; for two seconds nothing moves, then his chest rises in one long breath, his fingers uncurl, and every ribbon of wind in the cave rushes outward past the camera.","The turning point. Hold still, then let go."),
 ("The leaf lands",4.8,"EXT. SILENT FOREST","","And the wind let go.",[],"Wide shot, camera still. A misty Indian jungle in which hundreds of leaves hang motionless in mid-air and a waterfall stands still like glass. All at once the leaves fall, the waterfall crashes into its pool, and birds burst out of the trees in golden light.","From a photograph to a living world in one second."),
 ("The drum finishes",4.8,"EXT. HILL VILLAGE FESTIVAL","","",[],"Medium wide shot, camera still. A small old Indian hill village with marigold garlands and lamps, a drummer frozen with his hand in the air above his drum and children frozen in mid-dance. The hand comes down on the drum, the children spin, garlands swing, lamp flames leap up, and everybody laughs with relief.","The beat they were all waiting for."),
 ("My face hurts",4.8,"INT. CAVE, WARM LIGHT","MARUTI","Father? My face hurts.",["MARUTI"],"Close-up, camera still. {MARUTI} sits up on a bed of leaves in golden light, blinking and sleepy, hair a mess, one hand holding his slightly swollen left cheek, and looks up at the empty air with trust. His hair stirs.","Thick with sleep, a little cross. Very sweet."),
 ("Every tree bows",4.8,"EXT. KISHKINDHA, GOLDEN MORNING","","And every tree in Kishkindha bowed at once.",[],"Very wide high shot, slow rise. An endless green jungle valley with a river in golden morning light. A great wave of wind crosses it and every tree bends low in the same direction, one after another, sending up birds and petals.","A father, overjoyed. The biggest picture in the film."),
 ]),
4:dict(title="A name",after="the bout with Airavata at the end of World 4",line="A small boy in a very large chair gets everything, including his name.",
 tone="Bright, funny and warm. The last shot has one small worry in it.",
 refs=[("anjana.jpg","ANJANA","full figure, laughing; and one head study, worried")],
 shots=[
 ("The best seat",4.8,"INT. HALL OF THE GODS","","They gave him the best seat in heaven. His feet did not reach the edge.",["HANUMAN"],"Wide shot, slow push in. In a vast bright hall of gold pillars and white cloud, {HANUMAN} sits on an enormous jewelled throne made for a giant, feet sticking straight out, swinging his toes and looking about with huge interest. Tall crowned gods stand in a half circle on either side, seen from behind and slightly out of focus.","Scale is the joke."),
 ("No weapon of mine",4.8,"INT. HALL OF THE GODS","BRAHMA","No weapon of mine will end you.",["BRAHMA"],"Medium shot, camera still. In a bright gold hall {BRAHMA} raises one open hand in blessing, smiling, and small white lotus petals of light drift down from it.","Formal words, a fond face."),
 ("A hundredth part",4.8,"INT. HALL OF THE GODS","SURYA","A hundredth part of my light. And when you are ready, lessons.",["SURYA","HANUMAN"],"Medium shot, camera still. In a bright gold hall {SURYA} bends down and places a small round spark of sunlight into the cupped hands of {HANUMAN}, whose face lights up gold with wonder.","The word lessons should worry the boy a tiny bit."),
 ("Indra comes down",4.8,"INT. HALL OF THE GODS","INDRA","I broke your jaw. I cannot unbreak it.",["INDRA","HANUMAN"],"Medium wide shot, camera still. In a bright gold hall {INDRA} takes off his tall crown, sets it on the step, and goes down on one knee so that his face is level with {HANUMAN}, who looks back at him calmly from the edge of a huge throne.","A king kneels to a child. Take it seriously."),
 ("The name",7.2,"INT. HALL OF THE GODS","INDRA","But nobody will forget who took my thunderbolt on the chin. Hanuman.",["INDRA","HANUMAN"],"Close two-shot, very slow push in. {INDRA}, without his crown, gently touches the chin of {HANUMAN} with one finger. A soft gold light spreads from the boy's jaw. Indra smiles, sad and proud together.","This is where the game's title is spoken for the first time."),
 ("Ha-nu-man",4.8,"INT. HALL OF THE GODS","HANUMAN","Ha-nu-man.",["HANUMAN"],"Close-up, camera still. {HANUMAN} looks up as if tasting a word, thinks about it, then grins a wide, slightly crooked, delighted grin straight past the camera. Gold light and drifting petals behind him.","Hold on the crooked grin. He will smile like this from now on."),
 ("Home",4.8,"EXT. FOREST CLEARING, LATE AFTERNOON","ANJANA","What did they give you?",["ANJANA"],"Wide shot, camera still. In a sunny jungle clearing with a small stone cottage, {ANJANA} runs towards the camera with her arms open, laughing with relief, braid flying, dropping a basket of mangoes behind her.","A mother who has not slept."),
 ("Everything",4.8,"EXT. FOREST CLEARING, LATE AFTERNOON","HANUMAN","Everything!",["HANUMAN"],"Medium wide low shot, camera still. In a sunny jungle clearing {HANUMAN} holds up with both hands a golden ribbed mace twice as big as he is, wobbling a little under it, beaming with pride. A flowerpot behind him tips over.","Pure pride. Let the flowerpot fall."),
 ("Over his shoulder",7.2,"EXT. FOREST CLEARING, LATE AFTERNOON","","She laughed. Then she looked at the size of the gada, and at the size of the world.",["ANJANA","HANUMAN"],"Medium close shot, very slow push in. {ANJANA} kneels in a sunny clearing hugging {HANUMAN}, who is seen from behind. Over his shoulder her laughing face slowly becomes thoughtful, and a little worried, as she looks at an enormous golden mace lying across a broken garden wall.","The turn is only in her eyes."),
 ]),
5:dict(title="Until someone reminds you",after="Hanuman sits down with his reflection at the end of World 5",line="A boy forgets how strong he is, and finds out who he is.",
 tone="Quiet and kind. The sages are tired, not angry. Nobody is being punished.",
 refs=[("sage.jpg","SAGE","full figure, leaning on a staff, gentle")],
 shots=[
 ("The half-circle",4.8,"EXT. ASHRAM, EVENING","SAGE","Child, you do not know how strong you are.",["SAGE","HANUMAN"],"Wide shot, very slow push in. In a quiet hermitage of thatched huts under a great tree at evening, five old hermits in ochre robes sit in a half circle round a small fire. In front stands {SAGE}. Facing them, head bowed and seen from behind, stands {HANUMAN}. A row of mended clay water pots stands beside him.","He already knows he did wrong. They know that he knows."),
 ("You shall not know",4.8,"EXT. ASHRAM, EVENING","SAGE","So: you shall not know how strong you are.",["SAGE"],"Medium close-up, camera still. By firelight {SAGE} raises one open hand, sad and gentle, eyes shining. A small breeze moves his beard.","A blessing in the shape of a loss."),
 ("It leaves him",7.2,"EXT. ASHRAM, EVENING","","",["HANUMAN"],"Medium shot, camera still. {HANUMAN} stands in evening light. A soft gold glow lifts slowly off his shoulders and hands like fireflies, drifts up past his face and away into the dark blue sky. He watches it go, more curious than sad, and reaches up a hand a moment too late.","Like a word on the tip of the tongue."),
 ("What was it",4.8,"EXT. ASHRAM, EVENING","HANUMAN","I had something. Just now. What was it?",["HANUMAN"],"Close-up, camera still. By firelight {HANUMAN} looks at his empty open hands, puzzled, then up at somebody taller with his eyebrows raised.","Not tragic. Honestly puzzled."),
 ("For ever?",4.8,"EXT. ASHRAM, EVENING","ANJANA","For ever?",["ANJANA"],"Medium close-up, camera still. By firelight {ANJANA} kneels with one arm round her small son's shoulders and looks up steadily at someone out of frame, asking the hardest question calmly.","Every parent in the audience asks it with her."),
 ("Until",7.2,"EXT. ASHRAM, NIGHT","SAGE","Until someone who loves him reminds him, on the day it is needed.",["SAGE"],"Medium shot, slow drift upward. {SAGE} shakes his head with a small smile and looks up. The camera follows his look up through dark leaves to a clear night sky, where one gold spark takes its place among the stars.","A promise. The spark waits in the sky until the last film."),
 ("Still me",4.8,"EXT. FOREST PATH, MOONLIGHT","HANUMAN","Am I still me?",["HANUMAN","ANJANA"],"Wide shot from behind, camera following slowly. On a moonlit forest path {ANJANA} and {HANUMAN} walk home hand in hand. The boy drags an ordinary-sized golden mace behind him, then stops and looks up at her.","Two small figures and a lot of night."),
 ("More you",9.6,"EXT. FOREST PATH, MOONLIGHT","ANJANA","You mended nineteen water pots today without being told. You are more you than you were yesterday.",["ANJANA","HANUMAN"],"Medium shot, very slow push in. On a moonlit forest path {ANJANA} crouches to be level with {HANUMAN}, wipes a smudge of clay off his cheek with her thumb, and smiles. He thinks about it, then smiles back his slightly crooked smile and takes her hand. In the last three seconds they walk on out of the picture and fireflies drift across the empty path.","The heart of the whole game. Do not rush it."),
 ]),
6:dict(title="The fee",after="the Sun's examination at the end of World 6",line="A pupil insists on paying, and a story that starts here waits for him.",
 tone="Golden and proud, then peaceful, then one shiver at the very end.",
 refs=[("grown-hanuman.jpg","","adult Hanuman seen from behind only: broad back, topknot, saffron dhoti, long tail, golden mace beside him")],
 shots=[
 ("Go home",4.8,"EXT. WESTERN SKY, SUNSET","SURYA","You have learned it all, and you did it backwards. Go home.",["SURYA"],"Wide shot, camera still. At sunset over a western ocean, a great chariot of light drawn by seven golden horses slows down and stops on a bank of cloud for the first time. {SURYA} looks down from it, very proud and trying to hide it.","A strict teacher on the last day of term."),
 ("I have not paid you",4.8,"EXT. WESTERN SKY, SUNSET","HANUMAN","I have not paid you.",["HANUMAN"],"Medium shot, camera still. On a gold sunset cloud {HANUMAN} stands very straight with his palms joined and a small palm-leaf book tucked under one arm. He does not move to leave.","Polite, and immovable."),
 ("Watching you",4.8,"EXT. WESTERN SKY, SUNSET","SURYA","Watching you was the payment.",["SURYA"],"Medium close-up, camera still. {SURYA}, lit by sunset, waves the question away kindly with one hand and turns back to his reins.","He thinks that has settled it."),
 ("Not how it works",4.8,"EXT. WESTERN SKY, SUNSET","HANUMAN","That is not how it works.",["HANUMAN"],"Close-up, camera still. {HANUMAN} at sunset, eyebrows together, completely serious, shakes his head once and holds his gaze.","He has never been more sure of anything."),
 ("Look after my son",7.2,"EXT. WESTERN SKY, SUNSET","SURYA","Then look after my son, Sugriva. He will need a friend more than he will need a crown.",["SURYA","HANUMAN"],"Wide shot, slow pull back. {SURYA} throws back his head and laughs, and every cloud in the sky turns gold at once. Then he bends and lays a hand on the head of {HANUMAN}, small beside the great chariot of light.","The laugh lights the sky. The hand on the head is a contract."),
 ("The first clearing",7.2,"EXT. KISHKINDHA CLEARING, DUSK","","The elder was asleep by the door, with a mango in his lap. He had been keeping it for somebody.",["ELDER","HANUMAN"],"Wide shot, slow push in. A jungle clearing at dusk with a carved temple door and a small stone lamp shrine. {ELDER} sleeps sitting against the door with a ripe mango in his lap. {HANUMAN} tiptoes in, sits down beside him, leans his head on the old one's arm and looks at the mango with a smile.","He is home. The mango was always enough."),
 ("Have you forgotten",7.2,"EXT. SOUTHERN SHORE, GREY DAWN, YEARS LATER","JAMBAVAN","Why are you so quiet, son of the wind? Have you forgotten?",[],"Very wide shot, camera still. Years later. A grey dawn on a rocky southern shore in front of an endless dark ocean. A broad-shouldered grown man with a topknot, a saffron dhoti and a long tail sits alone on a rock with his back to the camera, a golden mace beside him. A huge old brown bear with a white muzzle and a gold armband walks slowly into the frame and sits down beside him.","We never see his face. We do not need to."),
 ("One breath in",7.2,"EXT. SOUTHERN SHORE","","",[],"Slow push in from behind towards the back of a broad-shouldered grown man with a topknot and a saffron dhoti sitting on a rock before a dark ocean. The waves go perfectly still. A single gold spark falls from the dawn sky and settles on his shoulder. His head lifts. The wind rises and lifts his hair and the edge of his dhoti. He takes one deep breath in, and the picture cuts to black for the last second.","End on black. The next thing he does is the Ramayana."),
 ]),
}
def tc(t): return f"{int(t//60)}:{t%60:04.1f}"
for n,f in FILMS.items():
    d=ROOT/f"cutscene-{n}"; (d/'clips').mkdir(parents=True,exist_ok=True); (d/'refs').mkdir(exist_ok=True)
    (d/'clips/.gitkeep').write_text(''); 
    assert abs(sum(s[1] for s in f['shots'])-48)<1e-6,n
    out=[f"# Film {n}: \"{f['title']}\"",'',f"Plays when {f['after']}. 48 seconds, {len(f['shots'])} shots, no sound.",'',f"**In one line:** {f['line']}",'',f"**Tone:** {f['tone']}",'',
     "Read [the style guide](../cutscene-1/STYLE.md) first. The delivery rules are in [MUSE-QUEUE.md](../MUSE-QUEUE.md).",'','## First, the reference pictures','',"These are already painted and in `refs/`. Attach them to every shot that names them. The prompts are here in case one needs redoing.",'',
         "`refs/scene-a.jpg` and so on are finished paintings from the same film. Use one as the first frame wherever it matches the shot, and as the colour guide everywhere else. They are 3:2, so crop them to 16:9.",'']
    for fn,who,desc in f['refs']:
        p=(C[who][0]+': ' if who else '')+desc
        out+=[f"**`refs/{fn}`**",'','```text',f"Character model sheet, 16:9, plain pale parchment background. {p[0].upper()+p[1:]}. Hand-painted Indian storybook style, soft visible brushwork, thin dark-brown outlines. Dignified and kind. No text, no labels, no watermark.",'```','']
    t=0; rows=[]; body=[]
    for i,(name,L,place,who,line,cast,prompt,direct) in enumerate(f['shots'],1):
        rows.append(f"| {i} | {tc(t)} | {tc(t+L)} | {L} s | {name} |")
        att=[f"`docs/{C[c][1]}`" for c in cast] or (["`refs/grown-hanuman.jpg`"] if n==6 else ["nothing"])
        text=prompt
        for c in C: text=text.replace('{'+c+'}',C[c][0])
        assert '{' not in text
        cap=f"> **{who or 'NARRATOR'}:** {line}" if line else "> *(no caption)*"
        body+=[f"## Shot {i}. {name}: {L} s",'',f"**{place}**",'',cap,'',f"- **Direction:** {direct}",f"- **Attach:** {', '.join(att)}",f"- **Save as:** `clips/shot-{i}.mp4`",'','```text',text+' '+LOOK,'```','']
        t += L
    out+=['## Timing','','Captions are drawn by the game and are listed so you know what each shot is saying.','','| Shot | In | Out | Length | What happens |','|---|---|---|---|---|']+rows+['']+body
    (d/'PROMPTS.md').write_text('\n'.join(out).rstrip()+'\n')
q='''# Muse queue

Work for Muse on this game. **Muse: open this file, do the first film that is not finished,
then stop.** Claude writes the briefs and puts the finished clips in the game.

## How to pick up work

1. Go down the table. A film is finished when its `clips/` folder has every shot listed in
   its `PROMPTS.md`. Take the first film that is missing shots, and make only the missing ones.
2. Read that film's `PROMPTS.md` and [cutscene-1/STYLE.md](cutscene-1/STYLE.md).
3. The character sheets and key paintings are ready in the film's `refs/`. Look at them first.
4. Make one clip per shot, with its prompt as written and its pictures attached.
5. Look at every clip against the checklist below. Redo it once if it fails. If it still
   fails, keep the better take and say what is wrong in `clips/NOTES.md`.
6. Stop after one film.

Only add files inside `docs/cutscene-*/refs/` and `docs/cutscene-*/clips/`. Do not change
the game, edit the clips together, commit, or push.

| Order | Film | Brief | Shots | Plays after |
|---|---|---|---|---|
'''
for n,f in FILMS.items(): q+=f"| {n-1} | {n}. {f['title']} | [cutscene-{n}/PROMPTS.md](cutscene-{n}/PROMPTS.md) | {len(f['shots'])} | World {n} |\n"
q+='''
Film 1, "Not that one", is finished and in the game. It is the standard to match.

## What to hand back

- `clips/shot-1.mp4`, `clips/shot-2.mp4` and so on. Extra takes: `shot-2b.mp4`.
- 16:9, 1280x720 or larger, 24 frames a second, H.264 MP4, no sound needed.
- **At least one second longer than the length given**, so there is room to trim.
- Reference pictures as JPG in `refs/`, with the file names given in the brief.

## Check each clip

- [ ] Hanuman has a boy's face, one tail, a red U tilak, and only the jewellery in his model sheet.
- [ ] He wears the same clothes from the first frame to the last.
- [ ] Each god matches their reference picture and looks dignified.
- [ ] The gada is a golden ribbed mace.
- [ ] No text, watermark, extra people or moving mouths.
- [ ] Faces stay out of the bottom quarter, where the captions go.
- [ ] Shots that ask for stillness at the end really are still.
'''
(ROOT/'MUSE-QUEUE.md').write_text(q)
