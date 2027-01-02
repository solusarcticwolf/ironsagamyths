/* Iron Saga Myths — The Cursed Grimoire · Japanese chapter data.
   Classic script. Merges into window.ISM_GRIMOIRE_DATA (does not overwrite). */
(function () {
  'use strict';
  var EP = 'https://www.tiktok.com/@ironsagamyths';
  function ep(title) { return { title: title, url: EP, available: false }; }
  function P(n) { return 'grimoire/assets/portraits/' + n + '.webp'; }

  var entries = [
    {
      id: 'jp-torii', name: 'Torii & Yurei', epithet: 'The Gate of Thresholds · Pale Spirits of Unfinished Grief',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'spirit', inTrials: true, trialJumpKey: 'jp-torii',
      portrait: P('jp-torii'), portraitPos: 'center 25%', ribbonColor: '#d8402c',
      origins: 'A Shinto torii marks the threshold where the ordinary world ends and sacred ground begins. Beyond it, visitors purify hands and mouth at the temizu basin, and shimenawa ropes fence off the holy. Yūrei, the restless dead, are a separate tradition. Their famous look, white burial kimono, long black hair and no feet, was fixed by Edo-period painting and kabuki.',
      powers: ['Marking the boundary between profane and sacred', 'Purification and warding of impurity', 'Haunting through urami, a grudge that will not fade', 'Appearing as pale, footless apparitions', 'Drawing the living toward unfinished business'],
      symbols: ['Vermilion torii gate', 'Shimenawa rope and paper shide', 'Suzu shrine bell', 'White kyōkatabira burial kimono', 'Obon lanterns'],
      family: { parents: 'None. Not a single deity, but a gate and a class of spirits', siblings: 'Other yōkai and ghosts of the Hyaku Monogatari tradition', consorts: 'None', children: 'None' },
      myths: [
        { title: 'Oiwa of Yotsuya', summary: 'In Tsuruya Nanboku IV’s 1825 kabuki play Tōkaidō Yotsuya Kaidan, Oiwa is disfigured by poison and betrayed by her husband Iemon. She dies, and returns as a vengeful yūrei who destroys him.' },
        { title: 'Okiku and the Plates', summary: 'In the tale Banchō Sarayashiki, the servant Okiku is killed over a missing treasured plate and thrown into a well. Her spirit rises nightly, counting plates one to nine and wailing at the missing tenth.' },
        { title: 'The Return at Obon', summary: 'Each midsummer, at Obon, lanterns are lit to guide ancestral spirits home, then floated or burned to send them back. Families welcome the dead at the threshold of the house, a gate of a gentler kind.' }
      ],
      facts: ['The footless, long-haired ghost is often credited to the painter Maruyama Ōkyō in the 18th century. Earlier Japanese ghosts were drawn with feet.', 'Hokusai’s Hyaku Monogatari (c. 1831) print series gave faces to Oiwa, Okiku and other famous hauntings.', 'Torii are usually painted vermilion and the earliest attested gates predate written records, so their exact origin is still debated.'],
      counterparts: [
        { culture: 'Greek', name: 'Unburied Shades at the Styx', note: 'Restless unburied shades linger at the river’s edge until the proper rites are done, just as yūrei linger until grief is settled.' },
        { culture: 'Norse', name: 'Draugr', note: 'Returning dead, though draugr are physical and violent while yūrei are pale and vengeful.' },
        { culture: 'Egyptian', name: 'The Akh and the Duat Gates', note: 'Passing through guarded gates between worlds is a shared motif of sacred boundary and judgment.' }
      ],
      episode: ep('Torii & Yūrei — The Gate Trial'),
      links: [
        { target: 'jp-kitsune', type: 'ally', label: 'Inari’s foxes guard the red gates' },
        { target: 'jp-yomi', type: 'counterpart', label: 'The land the restless dead never left' },
        { target: 'jp-amaterasu', type: 'ally', label: 'Gates lead toward her shrine at Ise' },
        { target: 'jp-izanagi', type: 'ally', label: 'His misogi is the root of purification rites' }
      ]
    },
    {
      id: 'jp-izanagi', name: 'Izanagi & Izanami', epithet: 'The Divine Pair · Who Stirred the Brine and Made the Islands',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'kami', inTrials: true, trialJumpKey: 'jp-izanagi',
      portrait: P('jp-izanagi'), portraitPos: 'center 25%', ribbonColor: '#d9a441',
      origins: 'In the Kojiki (712) and Nihon Shoki (720), the primordial kami sent the last divine pair, “He Who Invites” and “She Who Invites”, to solidify the drifting earth. They stood on the Floating Bridge of Heaven and together produced the Japanese islands and many more kami. Their marriage ended in death, separation, and the birth of the sun, moon and storm.',
      powers: ['Creation of land and islands', 'Birth of the kami', 'Purification through misogi', 'Mastery of life and death (Izanami below, Izanagi above)', 'Command of the jeweled spear'],
      symbols: ['Ame-no-nuboko, the jeweled spear', 'Ame-no-ukihashi, Floating Bridge of Heaven', 'Onogoro island', 'Brine drops', 'Peach'],
      family: { parents: 'Descended from the primordial kami (Kamiyonanayo, the seven generations of the age of the gods)', siblings: 'None (by their generation they are also spouses)', consorts: 'Each other', children: 'The islands of Japan, many kami, and through Izanagi’s misogi Amaterasu, Tsukuyomi and Susanoo' },
      myths: [
        { title: 'Onogoro, the Self-Curdling Island', summary: 'Standing on the Floating Bridge, they lowered the jeweled spear into the brine and stirred. When they lifted it, drops fell and curdled into the island of Onogoro, where they built a pillar and a hall to marry.' },
        { title: 'The Birth of the Islands', summary: 'At the pillar, Izanami spoke first, and the first child, Hiruko, was born malformed and set adrift. Following heavenly advice, Izanagi spoke first instead. Awaji and the rest of the Ōyashima, the eight great islands, followed.' },
        { title: 'The Fire Child', summary: 'Giving birth to the fire kami Kagutsuchi, Izanami was fatally burned and died, descending to Yomi. Izanagi wept, killed Kagutsuchi in grief, and later bathed clean in the river at Tachibana, where Amaterasu, Tsukuyomi and Susanoo were born.' }
      ],
      facts: ['In the Kojiki, Amaterasu is born from Izanagi’s left eye, Tsukuyomi from his right eye and Susanoo from his nose.', 'The Nihon Shoki offers several “variant” versions of the creation, and not all of them agree on the order of births.', 'Tradition places Onogoro near Awaji island, and Izanagi is enshrined at Izanagi Jingū there.'],
      counterparts: [
        { culture: 'Greek', name: 'Uranus & Gaia', note: 'A cosmic couple whose union fills the world, though Greek myth ends in violence between the generations.' },
        { culture: 'Norse', name: 'Odin, Vili & Vé and Ymir', note: 'The world is made from a primordial body rather than stirred from the sea.' },
        { culture: 'Egyptian', name: 'Atum and the Primeval Mound', note: 'Land rising out of the waters to ground creation, like Onogoro from the brine.' }
      ],
      episode: ep('Izanagi & Izanami — The Brine Trial'),
      links: [
        { target: 'jp-yomi', type: 'family', label: 'Izanami, bride lost to the underworld' },
        { target: 'jp-amaterasu', type: 'family', label: 'Daughter born from his left eye' },
        { target: 'jp-tsukuyomi', type: 'family', label: 'Son born from his right eye' },
        { target: 'jp-susanoo', type: 'family', label: 'Son born from his nose' },
        { target: 'jp-torii', type: 'ally', label: 'His bath is the model of purification' }
      ]
    },
    {
      id: 'jp-amaterasu', frame: { src: 'portrait', box: [0.3, 0.15, 0.72, 0.55] }, name: 'Amaterasu', epithet: 'Amaterasu-Ōmikami · She Who Shines in Heaven',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'kami', inTrials: true, trialJumpKey: 'jp-amaterasu',
      portrait: P('jp-amaterasu'), portraitPos: 'center 18%', ribbonColor: '#e0a93a',
      origins: 'Born from Izanagi’s left eye when he washed in the river, Amaterasu was given Takamagahara, the High Plain of Heaven, to rule. She is the sun and the chief kami of Shinto. The imperial house traces its line to her through her grandson Ninigi, and her principal shrine stands at Ise, in Mie Prefecture.',
      powers: ['Sunlight and the turning of day', 'Sovereignty over Takamagahara', 'Divine authority of the imperial line', 'Weaving and rice cultivation', 'Guardian of the Three Imperial Regalia'],
      symbols: ['Yata no Kagami, the sacred mirror', 'The sun disk', 'Yasakani no Magatama, curved jewels', 'Kusanagi sword', 'Rice and the loom'],
      family: { parents: 'Izanagi (born from his left eye)', siblings: 'Tsukuyomi and Susanoo', consorts: 'None recorded', children: 'Ame-no-oshihomimi and others, born from the oath with Susanoo. Her grandson Ninigi descended to rule Japan' },
      myths: [
        { title: 'The Hidden Sun', summary: 'After Susanoo’s outrages, Amaterasu hid in the Ama-no-Iwato cave and the world went dark. The kami gathered outside, and Ame-no-Uzume danced on an overturned tub until the laughter drew Amaterasu to peek out.' },
        { title: 'The Mirror Lure', summary: 'When she opened the rock door, the kami held up a mirror. Startled by her own radiance, she stepped closer, and Ame-no-tajikarao hauled her out. A shimenawa rope was stretched behind her so she could not retreat.' },
        { title: 'The Descent of Ninigi', summary: 'Amaterasu sent her grandson Ninigi down to rule the land, giving him the mirror, the sword and the jewels. Ninigi’s great-grandson became Emperor Jimmu, the traditional first emperor.' }
      ],
      facts: ['The Yata no Kagami is said to be kept at Ise Grand Shrine and is never shown to the public.', 'Ise Shrine is ritually rebuilt every twenty years, a practice called Shikinen Sengū, kept up for over a thousand years.', 'The Three Imperial Regalia are the mirror, Kusanagi sword and Yasakani no Magatama jewels.'],
      counterparts: [
        { culture: 'Greek', name: 'Helios', note: 'The sun personified, though Helios is a driver of a chariot and Amaterasu a sovereign.' },
        { culture: 'Norse', name: 'Sól', note: 'A sun goddess, chased across the sky by the wolf Sköll.' },
        { culture: 'Egyptian', name: 'Ra', note: 'Sun ruler whose line of kings descends from him, like the emperors from Amaterasu.' }
      ],
      episode: ep('Amaterasu — The Mirror Trial'),
      links: [
        { target: 'jp-susanoo', type: 'rival', label: 'Storm-brother who drove her into the cave' },
        { target: 'jp-tsukuyomi', type: 'rival', label: 'Moon-brother she refused to see again' },
        { target: 'jp-izanagi', type: 'family', label: 'Father, and her birth from his eye' },
        { target: 'jp-torii', type: 'ally', label: 'Shimenawa and gates mark her sacred ground' }
      ]
    },
    {
      id: 'jp-susanoo', name: 'Susanoo', epithet: 'Susanoo-no-Mikoto · Storm-Lord and Slayer of the Eight-Headed Serpent',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'kami', inTrials: true, trialJumpKey: 'jp-susanoo',
      portrait: P('jp-susanoo'), portraitPos: 'center 25%', ribbonColor: '#b8321f',
      origins: 'Born from Izanagi’s nose, Susanoo was assigned the sea, but he wept and raged for his mother in Yomi until the land withered. Exiled from Takamagahara after wrecking his sister’s hall, he descended to Izumo. There he became a hero, slew Yamata no Orochi, and founded the line of Izumo’s kami.',
      powers: ['Storms and the sea', 'Slaying serpents and monsters', 'Poetry and the founding of a home', 'Fierce, disruptive strength', 'Authority in the underworld Ne-no-kuni'],
      symbols: ['Kusanagi-no-Tsurugi, the grass-cutting sword', 'Eight sake vats', 'Storm clouds', 'Yamata no Orochi', 'The comb in Kushinada’s hair'],
      family: { parents: 'Izanagi (born from his nose)', siblings: 'Amaterasu and Tsukuyomi', consorts: 'Kushinada-hime', children: 'Yashimajinumi and, in later lineage, Ōkuninushi is counted among his descendants' },
      myths: [
        { title: 'Exile from Heaven', summary: 'Before his exile Susanoo destroyed rice field ridges, fouled the palace, and hurled a flayed horse into Amaterasu’s weaving hall. His sister hid in the cave and the gods expelled him with fines and a cut beard.' },
        { title: 'Yamata no Orochi', summary: 'At the Hi River in Izumo he met Ashinazuchi and Tenazuchi weeping for the last of eight daughters. Susanoo had eight vats of strong sake set out. The serpent with eight heads and eight tails drank and slept, and he cut it apart.' },
        { title: 'The Sword in the Tail', summary: 'Inside the fourth tail his blade struck something hard and chipped. Cutting it open, he found a great sword, later Kusanagi-no-Tsurugi, originally called Ame-no-Murakumo. He presented it to Amaterasu, and built a palace in Suga.' }
      ],
      facts: ['In the Kojiki, he turned Kushinada-hime into a comb and wore her in his hair as he fought the serpent.', 'On finishing his palace in Suga, he composed what tradition calls the first waka poem, “Yakumo tatsu…”.', 'The Nihon Shoki gives variant versions of the serpent tale, including different names for the sword.'],
      counterparts: [
        { culture: 'Greek', name: 'Perseus & Heracles', note: 'Monster-slayers who rescue a maiden. Perseus and Andromeda is the closest parallel.' },
        { culture: 'Norse', name: 'Thor', note: 'Storm-bringer, fighter of serpents and giants, yet also a protector.' },
        { culture: 'Egyptian', name: 'Set', note: 'Storm-god and disruptor who is both chaotic and a defender of the solar barque against Apep.' }
      ],
      episode: ep('Susanoo — The Serpent Trial'),
      links: [
        { target: 'jp-amaterasu', type: 'rival', label: 'Sister whose hall he desecrated' },
        { target: 'jp-izanagi', type: 'family', label: 'Father, exiled him to the sea' },
        { target: 'jp-yomi', type: 'family', label: 'Wept for his mother Izanami' },
        { target: 'jp-raijin', type: 'ally', label: 'Fellow storm power of the wind and sky' }
      ]
    },
    {
      id: 'jp-raijin', name: 'Raijin & Fujin', epithet: 'Lords of Thunder and Wind · Bearers of the Drum and the Bag',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'kami', inTrials: true, trialJumpKey: 'jp-raijin',
      portrait: P('jp-raijin'), portraitPos: 'center 25%', ribbonColor: '#8a3fb0',
      origins: 'Raijin is the thunder kami, shown beating a ring of drums. Fūjin is the wind, shown with a great bag. Their roots differ. Thunder deities appear in the Kojiki on Izanami’s corpse in Yomi, while Fūjin’s later iconography draws on Buddhist guardian imagery, with the Shinto wind kami Shinatsuhiko as a close native counterpart. Together they became a famous paired image.',
      powers: ['Thunder and lightning', 'Gales and storms', 'Rain for the rice fields', 'Protective force against evil', 'Divine wind'],
      symbols: ['Ring of tsuzumi-daiko drums', 'Wind bag', 'Lightning', 'Red and green skin', 'Fierce demon-like faces'],
      family: { parents: 'Raijin is linked to Izanami’s corpse in Yomi in the Kojiki (eight thunder kami). Fūjin’s origin is less clearly stated', siblings: 'Each other, as a pair', consorts: 'None recorded', children: 'None recorded' },
      myths: [
        { title: 'The Thunder Kami of Yomi', summary: 'When Izanagi looked on Izanami in Yomi, eight thunder deities were growing out of her rotting body. Later, they joined the hags in chasing him back toward the living world.' },
        { title: 'The Screen of Sōtatsu', summary: 'In the early 17th century, Tawaraya Sōtatsu painted the pair on a gold folding screen, Fūjin Raijin-zu, now held by Kennin-ji in Kyoto. Ogata Kōrin and later Sakai Hōitsu made their own celebrated versions.' },
        { title: 'The Divine Wind', summary: 'When Mongol fleets attacked Japan in 1274 and 1281, typhoons shattered the invaders’ ships. Later tradition named these storms kamikaze, the “divine wind”, and credited the gods of storm and sky.' }
      ],
      facts: ['Sanjūsangen-dō in Kyoto holds famous carved images of Fūjin and Raijin among its 28 guardians.', 'The Kaminarimon, “Thunder Gate”, of Sensō-ji in Asakusa, Tokyo, is flanked by statues of the two kami.', 'The usual colouring is a green Fūjin and a red Raijin, though versions vary.'],
      counterparts: [
        { culture: 'Greek', name: 'Zeus and Aeolus', note: 'Zeus wields the thunderbolt, and Aeolus keeps the winds in a bag, a close echo of Fūjin’s sack.' },
        { culture: 'Norse', name: 'Thor', note: 'Thunder-god with hammer and storm-goats, rolling thunder across the sky.' },
        { culture: 'Egyptian', name: 'Shu and Set', note: 'Shu is air and wind, and Set is storm and thunder, split across two deities as in the Japanese pair.' }
      ],
      episode: ep('Raijin & Fūjin — The Storm Trial'),
      links: [
        { target: 'jp-yomi', type: 'ally', label: 'Thunder deities of Yomi in the Kojiki' },
        { target: 'jp-susanoo', type: 'ally', label: 'Fellow storm power' },
        { target: 'jp-izanagi', type: 'rival', label: 'Chased him from Yomi' },
        { target: 'jp-torii', type: 'ally', label: 'Guardian statues at temple gates' }
      ]
    },
    {
      id: 'jp-tsukuyomi', frame: { src: 'portrait', box: [0.22, 0.08, 0.78, 0.6] }, name: 'Tsukuyomi', epithet: 'Tsukuyomi-no-Mikoto · The Moon Who Turned from the Sun',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'kami', inTrials: true, trialJumpKey: 'jp-tsukuyomi',
      portrait: P('jp-tsukuyomi'), portraitPos: 'center 18%', ribbonColor: '#8fb4d6',
      origins: 'Born from Izanagi’s right eye as he washed in the river, Tsukuyomi was given the realm of night. The Kojiki hardly says anything else about him. The Nihon Shoki adds the one famous tale, the killing of the food goddess Ukemochi, which explains why the sun and moon never meet in the sky.',
      powers: ['Moonlight and the night', 'Marking months and time', 'Rule of the night realm', 'Swift and deadly anger', 'Origins of grain from a corpse'],
      symbols: ['The moon', 'Night sky', 'The right eye of Izanagi', 'Ukemochi’s grains', 'Silkworms'],
      family: { parents: 'Izanagi (born from his right eye)', siblings: 'Amaterasu and Susanoo', consorts: 'None recorded', children: 'None recorded' },
      myths: [
        { title: 'The Banquet of Ukemochi', summary: 'In the Nihon Shoki, Amaterasu sends Tsukuyomi to visit the food goddess Ukemochi. She produces rice, fish and game from her mouth as a feast. Disgusted at being served from her mouth, he draws his sword and kills her.' },
        { title: 'The Separation', summary: 'When Amaterasu heard, she called him a wicked kami and declared she would not look upon him again. The two dwelled apart, and that is said to be why day and night are separate.' },
        { title: 'Crops from the Corpse', summary: 'From Ukemochi’s body grew the first crops. In the Nihon Shoki, horses and cattle came from her head, millet from her brow, silkworms from her eyebrows, and rice from her belly. Amaterasu took them for the world.' }
      ],
      facts: ['The Kojiki names him but gives him almost no story, while the Nihon Shoki carries the Ukemochi tale.', 'In the Kojiki, a similar killing, of the food goddess Ōgetsu-hime, is attributed to Susanoo instead.', 'Tsukuyomi is worshipped at Tsukiyomi Shrines, including one associated with Ise.'],
      counterparts: [
        { culture: 'Greek', name: 'Selene & Artemis', note: 'Moon personified as deity, with Artemis’ coolness and distance.' },
        { culture: 'Norse', name: 'Máni', note: 'A male moon deity who drives the moon across the sky, chased by a wolf, as Sól is the sun.' },
        { culture: 'Egyptian', name: 'Khonsu', note: 'A moon god who travels the night sky and marks time.' }
      ],
      episode: ep('Tsukuyomi — The Moon Trial'),
      links: [
        { target: 'jp-amaterasu', type: 'rival', label: 'Sister who would never look on him again' },
        { target: 'jp-izanagi', type: 'family', label: 'Father, born from his right eye' },
        { target: 'jp-susanoo', type: 'family', label: 'Brother, in a parallel food-goddess killing' },
        { target: 'jp-kitsune', type: 'ally', label: 'Foxes and the moonlit night' }
      ]
    },
    {
      id: 'jp-kitsune', name: 'Kitsune', epithet: 'Fox Spirits · Messengers of Inari, Masters of Illusion',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'spirit', inTrials: true, trialJumpKey: 'jp-kitsune',
      portrait: P('jp-kitsune'), portraitPos: 'center 25%', ribbonColor: '#e2692f',
      origins: 'Kitsune are fox spirits of great age and intelligence. Folklore divides them into zenko, benevolent foxes who serve the rice kami Inari, and nogitsune, wild foxes who trick and possess. They gain tails with age, up to nine, a motif shaped by Chinese fox lore, and they may shift into human shape, often that of a woman.',
      powers: ['Shapeshifting into humans', 'Illusion and foxfire', 'Possession, called kitsune-tsuki', 'Longevity and gathered wisdom', 'Blessing as Inari’s messengers'],
      symbols: ['Nine tails', 'Kitsunebi foxfire', 'Fushimi Inari torii tunnel', 'Sacred jewel', 'Rice and abura-age'],
      family: { parents: 'None in myth. They are spirits of fox lineage', siblings: 'Other yōkai and tanuki (rivals in trickery)', consorts: 'Human lovers in many folktales', children: 'Abe no Seimei, in the legend of Kuzunoha' },
      myths: [
        { title: 'Tamamo-no-Mae', summary: 'A beautiful court lady who enchanted Emperor Toba was unmasked as a nine-tailed fox. She fled to Nasu Plain and was slain, her spirit turning to the poisonous Sesshō-seki, the “killing stone”.' },
        { title: 'Kuzunoha', summary: 'A white fox saved by the man Abe no Yasuna took human form as Kuzunoha and married him. Their son was the onmyōji Abe no Seimei. Discovered, she left a poem behind and vanished into the forest of Shinoda.' },
        { title: 'The Fox Weddings', summary: 'Sunshowers are called kitsune no yomeiri, “the fox’s wedding”. Lantern lights glimpsed over hills at night were said to be kitsunebi, the fox-fire of a wedding procession.' }
      ],
      facts: ['Fushimi Inari Taisha in Kyoto is the head shrine of Inari, with thousands of vermilion torii forming tunnels up the mountain.', 'Kitsune statues at Inari shrines often hold a key, a jewel, a scroll or a sheaf of grain in their mouths.', 'Kitsune-tsuki, possession by a fox, was a recognised folk explanation for illness and madness.'],
      counterparts: [
        { culture: 'Greek', name: 'Teumessian Fox & Hermes', note: 'A fox that cannot be caught, and a trickster who crosses every boundary.' },
        { culture: 'Norse', name: 'Loki', note: 'Shapeshifting trickster, sometimes helper, sometimes threat.' },
        { culture: 'Egyptian', name: 'Wepwawet', note: 'A canid guide of paths and boundaries, jackal or wolf rather than fox.' }
      ],
      episode: ep('Kitsune — The Nine-Tailed Trial'),
      links: [
        { target: 'jp-torii', type: 'ally', label: 'Guardians of the Inari gates' },
        { target: 'jp-tsukuyomi', type: 'ally', label: 'Creatures of night and glimmering light' },
        { target: 'jp-amaterasu', type: 'rival', label: 'Illusion set against sun’s clear light' },
        { target: 'jp-yomi', type: 'counterpart', label: 'Spirits between the living and unseen' }
      ]
    },
    {
      id: 'jp-yomi', frame: { box: [0.15, 0.13, 0.95, 0.6] }, name: 'Yomi', epithet: 'Yomi-no-kuni · The Land of Darkness and the Bride Who Stayed',
      cultureLabel: 'Japanese',
      realm: 'japanese', category: 'underworld', inTrials: true, trialJumpKey: 'jp-yomi',
      portrait: P('jp-yomi'), portraitPos: 'center 25%', ribbonColor: '#7a2a3a',
      origins: 'Yomi-no-kuni is the land of the dead in the Kojiki and Nihon Shoki, reached by a long descent. Izanami went there after dying in childbirth. Because she ate food cooked in Yomi, the Yomotsu-hegui, she could not leave. Izanagi followed, saw her decayed body, fled, and sealed the road with a boulder.',
      powers: ['Dominion over the dead', 'Binding through the hearth of Yomi', 'Command of the eight thunder kami', 'Pursuit by Yomotsu-shikome, the hags of Yomi', 'Defilement and impurity (kegare)'],
      symbols: ['Chibiki-no-iwa, the great boulder', 'Yomotsu Hirasaka, the slope', 'Peaches', 'Maggots and thunder', 'Comb and vine crown'],
      family: { parents: 'Ruled by Izanami, herself a kami of the seventh divine generation', siblings: 'Izanagi is her husband and co-creator', consorts: 'Izanagi', children: 'Kagutsuchi and many kami. Eight thunder kami grew from her corpse' },
      myths: [
        { title: 'The Flight from Yomi', summary: 'Izanagi lit a tooth of his comb and saw Izanami rotting, with thunder kami on her body. Shamed, she sent the Yomotsu-shikome after him. He threw down his vine headdress and comb, which turned into grapes and bamboo shoots.' },
        { title: 'The Peaches and the Boulder', summary: 'At the foot of Yomotsu Hirasaka he threw three peaches, and the pursuing army fled. Then he blocked the pass with the boulder Chibiki-no-iwa, a rock that needed a thousand men to move, and Izanami stood on the other side.' },
        { title: 'The Vow', summary: 'Across the boulder they parted. Izanami swore to kill a thousand of Izanagi’s people each day. Izanagi replied that he would build fifteen hundred birthing huts, so that more are born than die.' }
      ],
      facts: ['The Yomotsu Hirasaka is traditionally identified with a place near Matsue in Shimane Prefecture, called Ifuya Slope.', 'After returning, Izanagi purified himself, an act that gave the world misogi and the births of Amaterasu, Tsukuyomi and Susanoo.', 'Yomi is a place of pollution and decay, not of punishment, a key difference from many afterlife myths.'],
      counterparts: [
        { culture: 'Greek', name: 'Hades and Persephone', note: 'A bride bound to the underworld by eating its food, and a husband who tries to retrieve her.' },
        { culture: 'Norse', name: 'Hel', note: 'A domain of the dead ruled by a half-decayed goddess.' },
        { culture: 'Egyptian', name: 'The Duat', note: 'The realm of the dead, with perilous gates and guardians on the way out.' }
      ],
      episode: ep('Yomi — The Boulder Trial'),
      links: [
        { target: 'jp-izanagi', type: 'family', label: 'Husband who fled her and sealed the pass' },
        { target: 'jp-raijin', type: 'ally', label: 'Eight thunder kami grew from Izanami' },
        { target: 'jp-susanoo', type: 'family', label: 'Son who wept for her until exile' },
        { target: 'jp-torii', type: 'counterpart', label: 'Threshold between worlds, of death not purity' }
      ]
    }
  ];

  var D = window.ISM_GRIMOIRE_DATA = window.ISM_GRIMOIRE_DATA || { realms: [], chapters: {} };
  D.chapters = D.chapters || {};
  D.chapters.japanese = {
    id: 'japanese', title: 'Japanese Chapter', subtitle: 'Kami & spirits of Takamagahara, Izumo & Yomi', entries: entries,
    config: {
      featured: ['jp-amaterasu', 'jp-susanoo', 'jp-yomi', 'jp-kitsune', 'jp-izanagi', 'jp-raijin'],
      defaultBookmarks: ['jp-amaterasu', 'jp-susanoo', 'jp-izanagi', 'jp-kitsune', 'jp-yomi', 'jp-raijin'],
      bannerIds: ['jp-amaterasu', 'jp-susanoo', 'jp-tsukuyomi', 'jp-yomi'],
      defaultSelected: 'jp-amaterasu',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'kami', label: 'Kami', cats: ['kami'] },
        { id: 'spirits', label: 'Spirits &amp; Yokai', cats: ['spirit'] },
        { id: 'underworld', label: 'Yomi', cats: ['underworld'] }
      ],
      catLabels: { kami: 'Kami', spirit: 'Spirit', underworld: 'Underworld' },
      threadLayout: {
        desk: {
          'jp-amaterasu': [14, 26], 'jp-izanagi': [38, 20], 'jp-tsukuyomi': [62, 26], 'jp-susanoo': [86, 20],
          'jp-torii': [14, 72], 'jp-kitsune': [38, 66], 'jp-yomi': [62, 72], 'jp-raijin': [86, 66]
        },
        phone: ['jp-izanagi', 'jp-amaterasu', 'jp-tsukuyomi', 'jp-susanoo', 'jp-yomi', 'jp-raijin', 'jp-torii', 'jp-kitsune']
      }
    }
  };

  D.realms = D.realms || [];
  var jr = null;
  for (var i = 0; i < D.realms.length; i++) { if (D.realms[i].id === 'japanese') { jr = D.realms[i]; break; } }
  if (jr) { jr.unlocked = true; jr.subtitle = 'Takamagahara, Izumo & Yomi'; }
  else { D.realms.push({ id: 'japanese', name: 'Japanese', subtitle: 'Takamagahara, Izumo & Yomi', unlocked: true, accent: '#d9a441' }); }
})();
