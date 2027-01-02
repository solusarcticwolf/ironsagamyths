/* Iron Saga Myths — The Cursed Grimoire · Norse chapter data.
   Classic script. Merges into window.ISM_GRIMOIRE_DATA (does not overwrite). Sources: the Poetic Edda (Völuspá, Grímnismál, Hávamál,
   Lokasenna, Hymiskviða, Þrymskviða, Vafþrúðnismál) and Snorri's Prose Edda (Gylfaginning). */
(function () {
  'use strict';
  var EP = 'https://www.tiktok.com/@ironsagamyths';
  function ep(title) { return { title: title, url: EP, available: false }; }
  function P(n) { return 'grimoire/assets/portraits/' + n + '.webp'; }

  var entries = [
    {
      id: 'norse-ravens', name: 'Huginn & Muninn', epithet: 'Thought and Memory · The Ravens of the All-Father',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'beast', inTrials: true, trialJumpKey: 'norse-ravens',
      portrait: P('norse-ravens'), portraitPos: 'center 22%', ribbonColor: '#6ef0b4',
      origins: 'Odin’s two ravens, named Huginn (“thought”) and Muninn (“memory” or “mind”). Each dawn he sends them out over the whole world, and at dinner they perch on his shoulders and tell him what they have seen and heard. They appear in Grímnismál, Gylfaginning and the skaldic poetry that calls Odin “raven-god”. In this realm they lead you up into the crown of Yggdrasil, the great ash at the centre of the cosmos.',
      powers: ['Flying over all nine worlds in a single day', 'Gathering news and secrets for Odin', 'Carrying thought and memory as if they were birds', 'Speaking into the All-Father’s ear', 'Watching the living and the dead'],
      symbols: ['Two black ravens', 'Odin’s shoulders', 'Yggdrasil’s branches', 'Battlefield carrion birds', 'The raven banner'],
      family: { parents: 'Not named in the sources', siblings: 'Each other', consorts: 'None', children: 'None. They are servants and companions of Odin' },
      myths: [
        { title: 'The Dawn Flight', summary: 'In Grímnismál Odin says Huginn and Muninn fly every day over the wide earth. He fears that Huginn will not come back, but he fears much more for Muninn.' },
        { title: 'The Raven God', summary: 'Skaldic poets called Odin “Hrafnáss” and “Hrafnagud”, the raven god, and called a battlefield his ravens’ feast. The birds follow him to war for the carrion of the slain.' },
        { title: 'The Raven Banner', summary: 'According to the sagas, Viking-age leaders fought under a banner with a raven on it, a sign that Odin watched over the battle.' }
      ],
      facts: ['Grímnismál states the fear for Muninn is greater than the fear for Huginn, a line scholars often read as memory being harder to replace than thought.', 'Ravens appear on Odin’s shoulders on Vendel and Viking-age helmet plates, pendants and gold bracteates.', 'Odin’s ravens are also called his “hunting birds”, and poets named a battlefield the “raven’s feast”.'],
      counterparts: [
        { culture: 'Greek', name: 'Athena’s owl', note: 'A sacred bird of wisdom that sees for a god, though it is one bird and carries no stolen secrets.' },
        { culture: 'Japanese', name: 'Yatagarasu', note: 'A three-legged crow sent from heaven to guide Emperor Jimmu, another bird who is a god’s messenger and guide.' },
        { culture: 'Egyptian', name: 'The Eyes of Horus', note: 'Two watching eyes, sun and moon, that look over the whole world for a sky-god.' }
      ],
      episode: ep('Huginn & Muninn — The Ravens Trial'),
      links: [
        { target: 'norse-odin', type: 'family', label: 'Their master, who fears for their return' },
        { target: 'norse-ragnarok', type: 'ally', label: 'They fly among the branches of Yggdrasil' },
        { target: 'norse-thor', type: 'ally', label: 'Carry news of the serpent to Asgard' }
      ]
    },
    {
      id: 'norse-odin', name: 'Odin', epithet: 'Allfather · Wanderer · He Who Hung Nine Nights',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'god', inTrials: true, trialJumpKey: 'norse-odin',
      portrait: P('norse-odin'), portraitPos: 'center 30%', ribbonColor: '#9fb4c4',
      origins: 'Son of Borr and the giantess Bestla. With his brothers Vili and Vé he killed the giant Ymir and shaped the world from the body. He rules Asgard and the hall Valhalla, and he is the god of wisdom, magic, poetry, war and the dead. He pays for his knowledge: an eye at Mímir’s well, and nine nights hanging on the windswept tree.',
      powers: ['Runes and the knowledge they hold', 'Seiðr, the magic of fate', 'Poetry, through the stolen mead', 'War, and command of the slain', 'Wisdom bought with sacrifice'],
      symbols: ['The spear Gungnir', 'The eight-legged horse Sleipnir', 'Two ravens, Huginn and Muninn', 'Two wolves, Geri and Freki', 'A broad hat and a blue-grey cloak, with one eye'],
      family: { parents: 'Borr and the giantess Bestla', siblings: 'Vili and Vé', consorts: 'Frigg, and many others in the tradition', children: 'Thor, Baldr, Víðarr, Váli and many more. Loki is his blood-brother' },
      myths: [
        { title: 'The Eye at Mímir’s Well', summary: 'Odin went to the giant Mímir’s well beneath Yggdrasil and asked for a drink of its wisdom. The price was one of his eyes, which he gave, and it rests in the well still.' },
        { title: 'The Runes on the Tree', summary: 'In Hávamál Odin says he hung on the windy tree nine nights, wounded by a spear and given to himself, with neither bread nor horn to comfort him. At the end he cried aloud, took up the runes and fell free.' },
        { title: 'The Mead of Poetry', summary: 'He stole the mead of poetry from the giant Suttungr, turning himself into a snake to crawl into the mountain and into an eagle to fly home with it. What spilled from his beak is the verse of bad poets.' },
        { title: 'The Death of Odin', summary: 'At Ragnarök he rides against Fenrir with Gungnir. The wolf swallows him, and his son Víðarr tears the wolf’s jaws apart to avenge him.' }
      ],
      facts: ['Odin has well over a hundred names in the Edda, including Grímnir (the masked), Gangleri (the wanderer) and Hangatýr (god of the hanged).', 'The hanged were sacrificed to him, and Adam of Bremen describes sacrifices of men and animals hung in a grove at Uppsala.', 'Wednesday is his day, “Wōden’s day”.'],
      counterparts: [
        { culture: 'Greek', name: 'Zeus & Prometheus', note: 'A king of the gods, together with a fire-thief who suffers for the knowledge he brings.' },
        { culture: 'Japanese', name: 'Amaterasu', note: 'A ruler of the gods who hides in darkness and comes out again, and whose wisdom is tied to sacrifice and light.' },
        { culture: 'Egyptian', name: 'Thoth', note: 'The god of writing and magic, whose words shape the world the way runes do.' }
      ],
      episode: ep('Odin — The Runes Trial'),
      links: [
        { target: 'norse-ravens', type: 'ally', label: 'His eyes and ears across the world' },
        { target: 'norse-thor', type: 'family', label: 'Son of Odin and the earth-goddess Jörð' },
        { target: 'norse-freyja', type: 'ally', label: 'She takes half the slain; he takes half' },
        { target: 'norse-loki', type: 'ally', label: 'Sworn blood-brother, later betrayer' },
        { target: 'norse-fenrir', type: 'rival', label: 'The wolf that swallows him at the end' }
      ]
    },
    {
      id: 'norse-thor', name: 'Thor', epithet: 'Lord of Thunder · Defender of Midgard · Hlórriði',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'god', inTrials: true, trialJumpKey: 'norse-thor',
      portrait: P('norse-thor'), portraitPos: 'center 45%', ribbonColor: '#b9d7e8',
      origins: 'Son of Odin and the earth-goddess Jörð. He is the strongest of the gods, the protector of gods and men from the giants, and the god of thunder, storms and oak trees. Of all the Norse gods he has the most surviving stories, and he is remembered in hundreds of hammer pendants. Here he takes his boat out to hook Jörmungandr, the serpent that circles the world.',
      powers: ['Thunder and lightning', 'Strength beyond any other god', 'Protection of Midgard from the giants', 'Throwing Mjölnir so that it returns', 'Hallowing weddings, oaths and boundaries'],
      symbols: ['The hammer Mjölnir', 'Iron gloves and the belt Megingjörð', 'Lightning', 'The goats Tanngrisnir and Tanngnjóstr', 'Oak trees'],
      family: { parents: 'Odin and Jörð', siblings: 'Baldr, Víðarr, Váli and many half-brothers', consorts: 'Sif', children: 'Magni, Móði and Þrúðr' },
      myths: [
        { title: 'Fishing for the World Serpent', summary: 'In Hymiskviða Thor rows out with the giant Hymir, baits a line with an ox’s head and hooks Jörmungandr. As the serpent rises, Hymir panics and cuts the line, and the monster sinks back. Thor leaves him unpunished only by letting it be.' },
        { title: 'The Theft of Mjölnir', summary: 'In Þrymskviða the giant Þrymr steals the hammer and demands Freyja as his bride. Thor dresses as the bride instead, with Loki as his maid, and when the hammer is brought for the wedding he kills the whole feasting hall.' },
        { title: 'The Road to Útgarða-Loki', summary: 'Thor and Loki travel to the halls of the giants, where they are tricked. Thor drinks from a horn that was secretly the sea, and lifts a cat that was really the world serpent.' },
        { title: 'The Last Blow', summary: 'At Ragnarök Thor kills Jörmungandr, then staggers nine steps and falls dead from its venom.' }
      ],
      facts: ['His hammer Mjölnir is the most common Norse symbol found in the archaeological record, worn as a pendant in Viking-age graves and hoards.', 'Thursday is his day, “Thor’s day”.', 'The serpent is the child of Loki and the giantess Angrboða, and he is cast by Odin into the sea, where he grows until he holds Midgard in his coils.'],
      counterparts: [
        { culture: 'Greek', name: 'Zeus', note: 'A sky-father who wields the thunderbolt against monsters and giants.' },
        { culture: 'Japanese', name: 'Raijin & Susanoo', note: 'A thunder kami and a storm god, including a serpent-slaying hero in Susanoo.' },
        { culture: 'Egyptian', name: 'Set', note: 'A storm god who defends the sun-barque from the serpent Apophis.' }
      ],
      episode: ep('Thor — The Serpent Trial'),
      links: [
        { target: 'norse-odin', type: 'family', label: 'His father, the All-Father' },
        { target: 'norse-loki', type: 'ally', label: 'Travelling companion, and later accuser' },
        { target: 'norse-freyja', type: 'ally', label: 'Wore bridal linen to save her from Þrymr' },
        { target: 'norse-ragnarok', type: 'rival', label: 'Kills the serpent and dies nine steps later' }
      ]
    },
    {
      id: 'norse-loki', name: 'Loki', epithet: 'The Trickster · Shape-shifter · Father of Monsters',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'god', inTrials: true, trialJumpKey: 'norse-loki',
      portrait: P('norse-loki'), portraitPos: 'center 22%', ribbonColor: '#e08a3c',
      origins: 'The son of the giant Fárbauti (and, in some sources, Laufey), yet counted among the Æsir and sworn blood-brother to Odin. Clever and restless, he helps the gods out of trouble he often causes. After the death of Baldr the gods finally bind him in a cave under a serpent. His wife Sigyn stays with him, and catches the venom in a bowl.',
      powers: ['Shape-shifting (salmon, mare, fly, falcon, and more)', 'Cunning and trickery', 'Flying on falcon feathers', 'Fathering monsters', 'Breaking any oath for a reason'],
      symbols: ['A net of fishing cords', 'A serpent above the bound figure', 'Sigyn’s bowl', 'A mouth stitched shut with thread', 'Flame'],
      family: { parents: 'Fárbauti and Laufey (or Nál)', siblings: 'Býleistr and Helblindi', consorts: 'Sigyn; the giantess Angrboða', children: 'Fenrir, Jörmungandr and Hel by Angrboða; Narfi and Váli (or Nari) by Sigyn; Sleipnir, as a mare, with the stallion Svaðilfari' },
      myths: [
        { title: 'Sif’s Hair and the Treasures', summary: 'Loki cut off Sif’s golden hair as a prank, and Thor threatened to break every bone in his body. To make amends Loki had the dwarves forge new hair of gold, and in the bargaining they also made Mjölnir, Odin’s spear Gungnir and Freyr’s ship Skíðblaðnir.' },
        { title: 'Baldr’s Death', summary: 'The gods made everything swear not to harm Baldr, but the mistletoe was overlooked. Loki, in disguise, found this out and put a twig of it in the blind god Höðr’s hand. Baldr fell dead.' },
        { title: 'The Binding', summary: 'The gods caught Loki, bound him across three stones with the entrails of his own son Narfi, and set a serpent above him dripping venom. Sigyn holds a bowl to catch it. When she turns away to empty it, the venom falls on his face, and his writhing is said to cause earthquakes.' },
        { title: 'Ragnarök', summary: 'When the world breaks, Loki is freed and steers the ship Naglfar, made of the fingernails of the dead, against the gods. He and Heimdallr kill each other.' }
      ],
      facts: ['Lokasenna is a whole Edda poem in which Loki insults every god at a feast and is driven out.', 'Loki gave birth to Odin’s horse Sleipnir himself, as a mare.', 'There is no firm evidence that Loki was ever worshipped: no place-names or sacrifices are tied to him.'],
      counterparts: [
        { culture: 'Greek', name: 'Prometheus & Hermes', note: 'A clever trickster who steals from the gods and is punished on a rock, and a messenger who lives by his wits.' },
        { culture: 'Japanese', name: 'Susanoo & Kitsune', note: 'A mischief-maker exiled from heaven, and a shape-shifting fox spirit.' },
        { culture: 'Egyptian', name: 'Set', note: 'A god of chaos who kills his own brother and is never quite cast out.' }
      ],
      episode: ep('Loki — The Venom Trial'),
      links: [
        { target: 'norse-fenrir', type: 'family', label: 'Father of the great wolf' },
        { target: 'norse-hel', type: 'family', label: 'Father of the queen of the dead' },
        { target: 'norse-odin', type: 'rival', label: 'Blood-brother turned enemy' },
        { target: 'norse-thor', type: 'ally', label: 'Fellow traveller to the giants’ halls' },
        { target: 'norse-ragnarok', type: 'rival', label: 'Steers Naglfar at the end' }
      ]
    },
    {
      id: 'norse-freyja', name: 'Freyja', epithet: 'Lady of the Vanir · Choosing of the Slain · Mistress of Fólkvangr',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'god', inTrials: true, trialJumpKey: 'norse-freyja',
      portrait: P('norse-freyja'), portraitPos: 'center 30%', ribbonColor: '#f0b060',
      origins: 'A goddess of the Vanir, who came to live among the Æsir after the Æsir–Vanir war. She is the goddess of love, fertility, gold and magic, and the one who takes half of those who fall in battle to her hall Sessrúmnir in the field of Fólkvangr. The valkyries, Odin’s battle-maidens, choose the slain for both halls and ride through the sky to bring them in.',
      powers: ['Seiðr, the magic of fate', 'Love, desire and fertility', 'Choosing half of the slain', 'Shape-shifting through her falcon-feather cloak', 'Weeping tears of red gold'],
      symbols: ['The necklace Brísingamen', 'The cloak of falcon feathers', 'A chariot drawn by cats', 'Her boar Hildisvíni', 'Spear and shield, with valkyrie riders'],
      family: { parents: 'Njörðr of the Vanir', siblings: 'Freyr, her twin', consorts: 'Óðr, who wanders and leaves her', children: 'Hnoss and Gersemi, whose names mean “treasure”' },
      myths: [
        { title: 'The Choosing of the Slain', summary: 'Grímnismál says Freyja has the power to choose half of the slain each day. Odin has the other half. Her hall is Sessrúmnir, “seat-roomy”, and her field is Fólkvangr, “field of the host”.' },
        { title: 'The Giant and the Bride', summary: 'In Þrymskviða the giant Þrymr steals Thor’s hammer and demands Freyja in exchange. She is so furious that the hall shakes and her necklace bursts. Thor goes in her place, dressed as the bride.' },
        { title: 'Brísingamen', summary: 'In later sources she earns her necklace by sleeping a night with each of four dwarves. Loki steals it and Heimdallr recovers it, fighting him in the form of a seal.' },
        { title: 'Tears of Gold', summary: 'When her husband Óðr went away, Freyja wept tears of red gold and searched for him through many lands under many names.' }
      ],
      facts: ['Friday is named for her or for Frigg, and scholars still argue which.', 'Valkyrie means “chooser of the slain”. In the poems they serve mead in Valhalla and ride over battlefields on horses whose manes drip dew.', 'Her name, Freyja, simply means “lady”.'],
      counterparts: [
        { culture: 'Greek', name: 'Aphrodite & Artemis', note: 'The goddess of love and desire, and a huntress who receives women and maidens who die.' },
        { culture: 'Japanese', name: 'Amaterasu & Ame-no-Uzume', note: 'A radiant goddess, and a dancer whose power draws the gods out of hiding.' },
        { culture: 'Egyptian', name: 'Hathor & Isis', note: 'A goddess of love and gold who is also a guardian of the dead.' }
      ],
      episode: ep('Freyja — The Slain Trial'),
      links: [
        { target: 'norse-odin', type: 'ally', label: 'Shares the slain with him' },
        { target: 'norse-thor', type: 'ally', label: 'He disguised himself as her to win back Mjölnir' },
        { target: 'norse-hel', type: 'counterpart', label: 'Another hall that receives the dead' }
      ]
    },
    {
      id: 'norse-fenrir', name: 'Fenrir', epithet: 'The Great Wolf · Fenrisúlfr · Hróðvitnir',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'beast', inTrials: true, trialJumpKey: 'norse-fenrir',
      portrait: P('norse-fenrir'), portraitPos: 'center 40%', ribbonColor: '#8a8680',
      origins: 'The child of Loki and the giantess Angrboða, raised by the gods in Asgard until he grew so large and strong that they feared him. They bound him with Gleipnir, a ribbon as thin as silk forged by the dwarves from six impossible things. Only Týr dared to put his hand in the wolf’s jaws as a pledge, and he lost it.',
      powers: ['Enormous strength', 'Rapid growth', 'Breaking any ordinary chain', 'Jaws that swallow gods', 'Jaws that gape from earth to sky at the end'],
      symbols: ['The wolf', 'The broken fetters Læðingr and Drómi', 'Gleipnir', 'Týr’s lost hand', 'The sword in his jaws'],
      family: { parents: 'Loki and Angrboða', siblings: 'Jörmungandr and Hel', consorts: 'Not named', children: 'Sköll and Hati (in some sources), the wolves that chase the sun and moon' },
      myths: [
        { title: 'The Binding', summary: 'The gods twice tried to bind Fenrir, with the chains Læðingr and Drómi. Fenrir broke both. Then the dwarves made Gleipnir from the sound of a cat’s footfall, a woman’s beard, a mountain’s roots, a bear’s sinews, a fish’s breath and a bird’s spittle. Suspicious, Fenrir asked that one of them put a hand in his mouth as a pledge.' },
        { title: 'Týr’s Hand', summary: 'Only Týr agreed. When Fenrir could not break the ribbon, the gods laughed, and Týr’s hand was bitten off at the wrist that is called the “wolf-joint”. The wolf was tied to the rock Gjöll and held with a sword between his jaws.' },
        { title: 'Ragnarök', summary: 'At the end Fenrir breaks free. His jaws gape from earth to heaven. He swallows Odin, and is killed by Odin’s son Víðarr.' }
      ],
      facts: ['Gleipnir’s six things are described in Gylfaginning as things that no longer exist, “which is why you have never heard of them”.', 'Fenrir’s name may mean “fen-dweller”. An old name, Fenrisúlfr, means “Fenrir’s wolf”.', 'Tyr’s name survives in Tuesday.'],
      counterparts: [
        { culture: 'Greek', name: 'Cerberus', note: 'A monstrous hound of the underworld, child of monsters, who guards a threshold.' },
        { culture: 'Japanese', name: 'Yamata no Orochi', note: 'A child-eating monster that the gods finally bind or slay, by a trick involving drink.' },
        { culture: 'Egyptian', name: 'Apophis', note: 'A cosmic monster bound and fought every night, and never fully slain.' }
      ],
      episode: ep('Fenrir — The Wolf Trial'),
      links: [
        { target: 'norse-loki', type: 'family', label: 'His father' },
        { target: 'norse-hel', type: 'family', label: 'His sister' },
        { target: 'norse-odin', type: 'rival', label: 'Swallows the All-Father at Ragnarök' },
        { target: 'norse-ragnarok', type: 'rival', label: 'Breaks his bonds when the world ends' }
      ]
    },
    {
      id: 'norse-hel', name: 'Hel', epithet: 'Queen of Helheim · Half Living, Half Dead',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'underworld', inTrials: true, trialJumpKey: 'norse-hel',
      portrait: P('norse-hel'), portraitPos: 'center 28%', ribbonColor: '#6e8ea8',
      origins: 'The daughter of Loki and the giantess Angrboða, and sister to Fenrir and Jörmungandr. Odin cast her into Niflheim and gave her authority over the nine worlds of those who die of sickness or old age. Gylfaginning describes her as half blue-black and half flesh-coloured. Her hall is Éljúðnir, and the dead reach it across the river Gjöll.',
      powers: ['Rule over Helheim and the dead who come to her', 'Keeping what she is given', 'Setting a price for release', 'A face half of life and half of death', 'A plate called Hunger and a knife called Famine'],
      symbols: ['A face divided in two', 'Her hall Éljúðnir', 'The river Gjöll and its bridge', 'The dog Garmr at Hel’s gate', 'Mist and cold'],
      family: { parents: 'Loki and Angrboða', siblings: 'Fenrir and Jörmungandr', consorts: 'None', children: 'None named' },
      myths: [
        { title: 'Odin Casts Her Down', summary: 'When the gods learned what the children of Loki would become, Odin threw the serpent into the sea, bound the wolf, and cast Hel into Niflheim, giving her rule over the dead.' },
        { title: 'Hermóðr’s Ride', summary: 'After Baldr’s death, Odin’s son Hermóðr rode nine nights down to Helheim on Sleipnir, over the Gjöll bridge, and asked Hel to let Baldr go. She said she would, if all things in the world wept for him.' },
        { title: 'The One Who Would Not Weep', summary: 'Everything wept but a giantess named Þökk, who said, “Let Hel keep what she has.” Many believe she was Loki in disguise. Baldr stayed in Helheim until after Ragnarök.' }
      ],
      facts: ['Gylfaginning says Hel’s plate is called Hunger, her knife Famine, her bed Sick-bed, and the threshold of her hall is Stumbling-block.', 'The English word “hell” comes from her name, and old Norse “Hel” is both the goddess and the place.', 'Those who died in battle did not go to Helheim but to Valhalla or Fólkvangr. Hel received those who died in their beds.'],
      counterparts: [
        { culture: 'Greek', name: 'Hades & Persephone', note: 'A ruler of the dead who will not give up what she is given, and whose hall holds a price for leaving.' },
        { culture: 'Japanese', name: 'Izanami of Yomi', note: 'A goddess of the dead who is half decayed and who holds those who have tasted her land.' },
        { culture: 'Egyptian', name: 'Osiris & Ammit', note: 'The rulers of the underworld’s judgment, for whom the dead must be weighed.' }
      ],
      episode: ep('Hel — The Helheim Trial'),
      links: [
        { target: 'norse-loki', type: 'family', label: 'Her father' },
        { target: 'norse-fenrir', type: 'family', label: 'Her brother, the wolf' },
        { target: 'norse-odin', type: 'rival', label: 'The father-god who cast her down' },
        { target: 'norse-freyja', type: 'counterpart', label: 'Receives the dead in her own hall' },
        { target: 'norse-ragnarok', type: 'ally', label: 'Her host marches at the end' }
      ]
    },
    {
      id: 'norse-ragnarok', name: 'Yggdrasil & Ragnarök', epithet: 'The World Tree · The Doom of the Gods',
      cultureLabel: 'Norse',
      realm: 'norse', category: 'underworld', inTrials: false, trialJumpKey: 'web',
      portrait: P('norse-ragnarok'), portraitPos: 'center 40%', ribbonColor: '#e08a3c',
      origins: 'Yggdrasil is the great ash at the centre of the cosmos, described in Völuspá and Grímnismál. Its three roots reach to the gods, the frost giants and Hel, and the nine worlds hang from it. Ragnarök, “the doom of the powers”, is the prophesied end: the bonds break, the wolf and the serpent come, the gods fall, and the earth sinks into the sea and rises again, green.',
      powers: ['Holding the nine worlds', 'Enduring damage and yet living', 'The gods ride to its court each day', 'The well of fate, Urðarbrunnr, at its root', 'The rebirth of the world after the fire'],
      symbols: ['An ash tree with three roots', 'The eagle and hawk in the branches', 'The squirrel Ratatoskr', 'The dragon Níðhöggr gnawing a root', 'Gjallarhorn and Surtr’s fire'],
      family: { parents: 'None named. It is older than the gods', siblings: 'None', consorts: 'None', children: 'The nine worlds: Asgard, Midgard, Helheim, Jötunheimr and the rest' },
      myths: [
        { title: 'The Three Roots', summary: 'Gylfaginning says one root goes to the Æsir, one to the frost giants, and one to Niflheim. Beneath the first is Urðr’s well, where the gods hold their court; beneath the second, Mímir’s well; beneath the third, the spring Hvergelmir, where Níðhöggr gnaws.' },
        { title: 'Fimbulwinter', summary: 'Völuspá and Gylfaginning foretell three winters with no summer between them. Brothers kill brothers, the wolf Sköll swallows the sun, and Hati the moon.' },
        { title: 'The Last Battle', summary: 'Fenrir breaks free, Jörmungandr rises from the sea, Loki steers the ship of the dead, and Surtr comes from the south with fire. Odin, Thor, Freyr and Loki fall.' },
        { title: 'The New Green Earth', summary: 'After the fire, the earth rises out of the sea, green and fair. Two humans, Líf and Lífþrasir, survive in the wood Hoddmímir’s holt, and Baldr returns from Hel.' }
      ],
      facts: ['Yggdrasil is sometimes read as “Odin’s horse”, the gallows on which he hung.', 'The tree is pictured trembling at the start of Ragnarök, “the ash stands shuddering, and the old tree groans”.', 'Völuspá ends with the great serpent Níðhöggr flying over the new world with corpses on its wings.'],
      counterparts: [
        { culture: 'Greek', name: 'The Fall of the Titans', note: 'A cosmic war in which an older order is thrown down to make way for a new one.' },
        { culture: 'Japanese', name: 'Izanami and the thousand deaths', note: 'A vow of mass death answered by a greater promise of birth.' },
        { culture: 'Egyptian', name: 'The Ogdoad and the Primeval Mound', note: 'Creation rising from the waters again and again.' }
      ],
      episode: ep('Ragnarök — The Doom of the Gods'),
      links: [
        { target: 'norse-odin', type: 'rival', label: 'Falls to Fenrir, and is avenged' },
        { target: 'norse-thor', type: 'rival', label: 'Slays the serpent and falls beside it' },
        { target: 'norse-loki', type: 'rival', label: 'Breaks loose to steer Naglfar' },
        { target: 'norse-fenrir', type: 'rival', label: 'Breaks his bonds' },
        { target: 'norse-hel', type: 'ally', label: 'Her host marches out' }
      ]
    }
  ];

  var D = window.ISM_GRIMOIRE_DATA = window.ISM_GRIMOIRE_DATA || { realms: [], chapters: {} };
  D.chapters = D.chapters || {};
  D.chapters.norse = {
    id: 'norse', title: 'Norse Chapter', subtitle: 'Gods, beasts & the dead of Asgard, Midgard & Helheim', entries: entries,
    config: {
      featured: ['norse-odin', 'norse-thor', 'norse-loki', 'norse-fenrir', 'norse-freyja', 'norse-hel'],
      defaultBookmarks: ['norse-odin', 'norse-thor', 'norse-loki', 'norse-fenrir', 'norse-hel', 'norse-ragnarok'],
      bannerIds: ['norse-odin', 'norse-thor', 'norse-fenrir', 'norse-hel'],
      defaultSelected: 'norse-odin',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'gods', label: 'Gods', cats: ['god'] },
        { id: 'beasts', label: 'Beasts &amp; Ravens', cats: ['beast'] },
        { id: 'doom', label: 'Dead &amp; Doom', cats: ['underworld'] }
      ],
      catLabels: { god: 'God', beast: 'Beast', underworld: 'Doom' },
      threadLayout: {
        desk: {
          'norse-ravens': [14, 26], 'norse-odin': [38, 20], 'norse-thor': [62, 26], 'norse-freyja': [86, 20],
          'norse-loki': [14, 72], 'norse-ragnarok': [38, 66], 'norse-fenrir': [62, 72], 'norse-hel': [86, 66]
        },
        phone: ['norse-odin', 'norse-ravens', 'norse-thor', 'norse-freyja', 'norse-ragnarok', 'norse-hel', 'norse-loki', 'norse-fenrir']
      }
    }
  };

  D.realms = D.realms || [];
  var nr = null;
  for (var i = 0; i < D.realms.length; i++) { if (D.realms[i].id === 'norse') { nr = D.realms[i]; break; } }
  if (nr) { nr.unlocked = true; nr.subtitle = 'Asgard, Midgard & Helheim'; }
  else { D.realms.push({ id: 'norse', name: 'Norse', subtitle: 'Asgard, Midgard & Helheim', unlocked: true, accent: '#6ef0b4' }); }
})();
