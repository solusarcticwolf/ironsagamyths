/* Iron Saga Myths — The Cursed Grimoire · Egyptian chapter data.
   Classic script. Merges into window.ISM_GRIMOIRE_DATA (does not overwrite). Sources: the Pyramid Texts, the Book of the Dead,
   Plutarch's De Iside et Osiride, the Contendings of Horus and Seth, the Book of the Heavenly Cow, the Book of Overthrowing Apep
   and the Dream Stele of Thutmose IV. */
(function () {
  'use strict';
  var EP = 'https://www.tiktok.com/@ironsagamyths';
  function ep(title) { return { title: title, url: EP, available: false }; }
  function P(n) { return 'grimoire/assets/portraits/' + n + '.webp'; }

  var entries = [
    {
      id: 'egypt-sphinx', name: 'The Sphinx', epithet: 'Guardian of Giza · Horemakhet · Lion of the Plateau',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'beast', inTrials: true, trialJumpKey: 'egypt-sphinx',
      portrait: P('egypt-sphinx'), portraitPos: 'center 40%', ribbonColor: '#e8b96a',
      origins: 'The Great Sphinx of Giza was carved from the bedrock beside the pyramid of Khafre, and is generally thought to date to his reign in the Old Kingdom. It has the body of a lion and the head of a king. Later Egyptians worshipped it as Horemakhet, “Horus in the horizon”, a guardian of the plateau and of the rising sun.',
      powers: ['Guarding the plateau of Giza', 'Watching the rising sun', 'Granting kingship, in the Dream Stele', 'Carrying the lion’s strength with a king’s face'],
      symbols: ['A lion’s body with a human head', 'The royal nemes headcloth', 'The Dream Stele between the paws', 'The rising sun on the horizon'],
      family: { parents: 'Not named in the sources', siblings: 'None', consorts: 'None', children: 'None. It is tied to the pharaoh Khafre, and honoured by Thutmose IV' },
      myths: [
        { title: 'The Dream of Thutmose IV', summary: 'The Dream Stele set between the Sphinx’s paws tells how the young prince Thutmose rested in its shade. The Sphinx spoke to him in a dream and promised him the throne if he cleared away the sand that buried it. He did, and he became king.' },
        { title: 'Horus in the Horizon', summary: 'In the New Kingdom the monument was worshipped as Horemakhet, “Horus in the horizon”, a form of the sun-god and of the king himself, rising over Giza each dawn.' },
        { title: 'The Other Sphinx', summary: 'The Greek sphinx is a different creature: a winged monster who sits on a hill and asks travellers a riddle. The Egyptian sphinx is a royal guardian and does not ask riddles.' }
      ],
      facts: ['The Sphinx is generally thought to have been carved for Khafre, but the evidence is indirect, and the identity of the face is still debated.', 'It was carved from a natural outcrop of limestone bedrock, and is often buried in sand up to its shoulders in old photographs.', 'The Dream Stele stands between the forepaws and is dated to the reign of Thutmose IV.'],
      counterparts: [
        { culture: 'Greek', name: 'The Sphinx of Thebes', note: 'A winged riddle-monster of the same name, but a different creature with a different purpose.' },
        { culture: 'Norse', name: 'Garmr', note: 'A guardian beast at a threshold, set to watch the approach to the halls of the dead.' },
        { culture: 'Japanese', name: 'Komainu', note: 'Paired lion-dogs that stand guard at shrine gates.' }
      ],
      episode: ep('The Sphinx — The Giza Trial'),
      links: [
        { target: 'egypt-horus', type: 'family', label: 'Worshipped as Horemakhet, Horus in the horizon' },
        { target: 'egypt-ra', type: 'ally', label: 'Watches the sun rise over Giza' },
        { target: 'egypt-sekhmet', type: 'counterpart', label: 'Another lion of Egypt, fierce and protective' }
      ]
    },
    {
      id: 'egypt-ra', name: 'Ra', epithet: 'The Sun · Lord of the Barque · Amun-Ra',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-ra-apep',
      portrait: P('egypt-ra-apep'), portraitPos: '30% 35%', ribbonColor: '#ffc95a',
      origins: 'The sun god of Heliopolis, creator of the world in several accounts, later merged with Amun as Amun-Ra. He gives light and life, sails the sky by day and the underworld by night, and is reborn at each dawn. The pharaoh was called “son of Ra”.',
      powers: ['Light and life', 'Sailing the sky by day and the Duat by night', 'Rebirth at every dawn', 'Creation, in the Heliopolitan account', 'A hidden name of great power'],
      symbols: ['The sun disk with the uraeus cobra', 'The falcon head', 'The solar barque', 'The scarab Khepri of the morning sun'],
      family: { parents: 'Not fixed; in some accounts self-created', siblings: 'None named', consorts: 'Not fixed', children: 'Shu and Tefnut in the Heliopolitan account; Ma’at is called his daughter' },
      myths: [
        { title: 'The Nightly Battle', summary: 'Each night Ra travels through the Duat in his barque, and the serpent Apep tries to stop the sun. Spells and the gods defeat the serpent, with Set often at the prow, so the sun can rise again.' },
        { title: 'The Heavenly Cow', summary: 'In the Book of the Heavenly Cow, Ra grows old and humans plot against him. He sends his Eye, as Sekhmet, to punish them, and then stops her with beer dyed red, which she drinks thinking it is blood.' },
        { title: 'The Hidden Name', summary: 'Ra had a secret name that held his power. Isis made a serpent that bit him and would heal him only if he told her the name, and so she learned it.' }
      ],
      facts: ['Amun-Ra joined the hidden king of Thebes with the sun god of Heliopolis, and was the chief god of the New Kingdom.', 'Khepri, the scarab beetle pushing the sun, stood for the morning form of Ra.', 'The pharaoh’s royal name included “Son of Ra” from the Fourth Dynasty onward.'],
      counterparts: [
        { culture: 'Greek', name: 'Helios & Apollo', note: 'A sun driving a chariot across the sky, and a god of light.' },
        { culture: 'Norse', name: 'Sól', note: 'The sun goddess, chased across the sky by a wolf.' },
        { culture: 'Japanese', name: 'Amaterasu', note: 'The sun goddess who hides in a cave and returns, and from whom the emperors descend.' }
      ],
      episode: ep('Ra & Apep — The Night Barque Trial'),
      links: [
        { target: 'egypt-apep', type: 'rival', label: 'The serpent that tries to stop the sun' },
        { target: 'egypt-set', type: 'ally', label: 'Stands at the prow and spears the serpent' },
        { target: 'egypt-sekhmet', type: 'family', label: 'His Eye, sent to punish mankind' },
        { target: 'egypt-maat', type: 'family', label: 'His daughter, the order he sails by' },
        { target: 'egypt-isis', type: 'rival', label: 'She learned his hidden name' }
      ]
    },
    {
      id: 'egypt-apep', name: 'Apep', epithet: 'Apophis · The Serpent of Chaos · Enemy of the Sun',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'beast', inTrials: true, trialJumpKey: 'egypt-ra-apep',
      portrait: P('egypt-ra-apep'), portraitPos: '85% 45%', ribbonColor: '#b84a3a',
      origins: 'The serpent of chaos, enemy of the sun and of order. Every night he lies in wait in the Duat and tries to swallow or stop the sun barque. He is linked with storms and darkness, and is never destroyed for good.',
      powers: ['Swallowing or stopping the sun barque', 'Darkness and storm', 'Embodying chaos against order', 'Returning every night'],
      symbols: ['A huge coiled serpent', 'The dark water of the Duat', 'The spear and the knife of the gods'],
      family: { parents: 'Not named in the sources', siblings: 'None named', consorts: 'None', children: 'None' },
      myths: [
        { title: 'The Nightly Battle', summary: 'Apep attacks the barque of Ra on its way through the Duat. The gods on board fight him, with Set often at the prow, and the sun is carried through to the dawn.' },
        { title: 'The Book of Overthrowing Apep', summary: 'A ritual text of spells and curses used to destroy the serpent. The priests spoke it, spat on and cut up figures of the snake, and trampled them, so the sun could keep rising.' },
        { title: 'Set Spears the Serpent', summary: 'Set’s strength and storm make him the one god who can stand at the prow against Apep and drive his spear into the serpent.' }
      ],
      facts: ['Priests made wax figures of Apep and burned or cut them in the ritual, to weaken the serpent for the next night.', 'Storms and eclipses could be read as Apep’s attacks on the sun.', 'Apep cannot be killed once and for all: the battle must be fought again every night.'],
      counterparts: [
        { culture: 'Greek', name: 'Typhon & Python', note: 'Serpent-monsters of storm and chaos, beaten by a sky-god.' },
        { culture: 'Norse', name: 'Jörmungandr & Fenrir', note: 'A world serpent and a great wolf, enemies who return at the end of the world.' },
        { culture: 'Japanese', name: 'Yamata no Orochi', note: 'An eight-headed serpent killed by a storm god.' }
      ],
      episode: ep('Ra & Apep — The Night Barque Trial'),
      links: [
        { target: 'egypt-ra', type: 'rival', label: 'Attacks his barque every night' },
        { target: 'egypt-set', type: 'rival', label: 'Speared by Set at the prow' },
        { target: 'egypt-duat', type: 'ally', label: 'Lies in wait in its dark waters' }
      ]
    },
    {
      id: 'egypt-osiris', name: 'Osiris', epithet: 'Lord of the Dead · The Green One · Wennefer',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'underworld', inTrials: true, trialJumpKey: 'egypt-isis-osiris',
      portrait: P('egypt-isis-osiris'), portraitPos: '50% 70%', ribbonColor: '#7fb37a',
      origins: 'One of the children of Geb and Nut, and a king of Egypt in myth, killed by his brother Set. He was restored and became the ruler and judge of the dead, and a god of rebirth and the flooding Nile.',
      powers: ['Rule and judgement of the dead', 'Rebirth', 'The flooding Nile and the growing grain', 'Kingship passed to his son'],
      symbols: ['Green or black skin', 'Mummy wrappings', 'The atef crown', 'The crook and flail', 'The djed pillar'],
      family: { parents: 'Geb and Nut', siblings: 'Isis, Set and Nephthys', consorts: 'Isis', children: 'Horus; Anubis in some traditions' },
      myths: [
        { title: 'The Murder', summary: 'Set killed his brother Osiris. In Plutarch’s account he tricked him into a chest, and later cut the body into pieces and scattered them.' },
        { title: 'Isis Gathers the Body', summary: 'Isis searched for her husband’s body and, with Nephthys, gathered the pieces. Osiris was restored, and their son Horus was conceived afterwards.' },
        { title: 'The Judgement of the Dead', summary: 'As lord of the underworld Osiris sits over the Hall of Two Truths, where hearts are weighed against the feather of Ma’at and the dead are judged.' }
      ],
      facts: ['The green skin of Osiris stands for plants and new life, and the black for the fertile silt of the Nile.', 'The Pyramid Texts already speak of Osiris as the king raised from death.', 'Every dead Egyptian could be called “an Osiris”, in the hope of rising as he did.'],
      counterparts: [
        { culture: 'Greek', name: 'Hades & Dionysus', note: 'A lord of the dead, and a god who is torn apart and returns.' },
        { culture: 'Norse', name: 'Baldr', note: 'A beloved god killed by a brother’s trick, who rules among the dead.' },
        { culture: 'Japanese', name: 'Izanagi & Izanami', note: 'A god’s journey to the land of the dead and what is lost there.' }
      ],
      episode: ep('Isis & Osiris — The Gathering Trial'),
      links: [
        { target: 'egypt-isis', type: 'family', label: 'His sister and wife' },
        { target: 'egypt-set', type: 'rival', label: 'His brother and murderer' },
        { target: 'egypt-nephthys', type: 'family', label: 'His sister, who mourned with Isis' },
        { target: 'egypt-horus', type: 'family', label: 'His son, born after his death' },
        { target: 'egypt-duat', type: 'ally', label: 'Rules the realm of the dead' }
      ]
    },
    {
      id: 'egypt-isis', name: 'Isis', epithet: 'Great of Magic · The Throne · Mother of Horus',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-isis-osiris',
      portrait: P('egypt-isis-osiris'), portraitPos: '25% 35%', ribbonColor: '#f0d28a',
      origins: 'The daughter of Geb and Nut, a goddess of great magic, healing and protection. She restored Osiris and protected their son Horus, and her wings spread in protection over the dead and the king.',
      powers: ['Great magic', 'Healing and protection', 'Restoring Osiris', 'Guarding the child Horus'],
      symbols: ['The throne hieroglyph on her head', 'Wings spread in protection', 'The tyet knot'],
      family: { parents: 'Geb and Nut', siblings: 'Osiris, Set and Nephthys', consorts: 'Osiris', children: 'Horus' },
      myths: [
        { title: 'The Search for Osiris', summary: 'When Set killed Osiris, Isis went looking for his body. In Plutarch’s account Set cut it into pieces and scattered them, and Isis gathered them together.' },
        { title: 'Horus in the Marshes', summary: 'Isis conceived Horus after Osiris died, and raised him in hiding in the marshes, out of Set’s sight.' },
        { title: 'The Secret Name of Ra', summary: 'She made a serpent from the earth and Ra’s spittle. It bit the sun god, and she would heal him only if he told her his hidden name. He did, and she gained his power.' }
      ],
      facts: ['Her name is written with the hieroglyph of a throne, and the king sits on her lap as on his seat of power.', 'In the Greek and Roman world her cult spread far beyond Egypt.', 'Plutarch’s De Iside et Osiride is the fullest ancient telling of her search for Osiris.'],
      counterparts: [
        { culture: 'Greek', name: 'Demeter', note: 'A goddess who searches the world for someone she has lost.' },
        { culture: 'Norse', name: 'Freyja & Frigg', note: 'A goddess of magic who mourns, and a mother who tries to save her son.' },
        { culture: 'Japanese', name: 'Izanagi', note: 'Someone who goes after the beloved dead, and the terror of what they find.' }
      ],
      episode: ep('Isis & Osiris — The Gathering Trial'),
      links: [
        { target: 'egypt-osiris', type: 'family', label: 'Her brother and husband' },
        { target: 'egypt-nephthys', type: 'family', label: 'Her sister, who searched with her' },
        { target: 'egypt-horus', type: 'family', label: 'Her son, raised in the marshes' },
        { target: 'egypt-set', type: 'rival', label: 'Her brother, who killed her husband' },
        { target: 'egypt-ra', type: 'rival', label: 'Won his hidden name by her magic' }
      ]
    },
    {
      id: 'egypt-nephthys', name: 'Nephthys', epithet: 'Lady of the House · Mourner · Protector of the Dead',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-isis-osiris',
      portrait: P('egypt-isis-osiris'), portraitPos: '85% 35%', ribbonColor: '#7a8fc4',
      origins: 'A daughter of Geb and Nut, sister of Isis, Osiris and Set, and wife of Set. She is a goddess of mourning and of the protection of the dead, often shown beside Isis at the bier.',
      powers: ['Mourning', 'Protecting the dead', 'Guarding with Isis at the bier'],
      symbols: ['The hieroglyphs of a house and a basket on her head', 'Wings of protection', 'A dark veil'],
      family: { parents: 'Geb and Nut', siblings: 'Isis, Osiris and Set', consorts: 'Set', children: 'Anubis in some traditions' },
      myths: [
        { title: 'The Two Mourners', summary: 'Nephthys and Isis mourned Osiris together, and are named as the two kites who wail over the dead king.' },
        { title: 'The Search', summary: 'She went with Isis to find the pieces of Osiris’s body, even though her own husband was the murderer.' },
        { title: 'Protector of the Dead', summary: 'Nephthys stands with Isis at the corners of the coffin and guards the mummy with her wings.' }
      ],
      facts: ['Her name in Egyptian means “lady of the house” or “mistress of the enclosure”.', 'In some traditions Anubis is her son by Osiris.', 'She and Isis are often pictured as a pair at either end of the coffin.'],
      counterparts: [
        { culture: 'Greek', name: 'Hecate', note: 'A goddess of thresholds and the night, at home among the dead.' },
        { culture: 'Norse', name: 'Sigyn', note: 'A wife who stays loyally by a husband in his suffering.' },
        { culture: 'Japanese', name: 'Jizo', note: 'A guardian who keeps the souls of the dead company.' }
      ],
      episode: ep('Isis & Osiris — The Gathering Trial'),
      links: [
        { target: 'egypt-isis', type: 'family', label: 'Her sister, and fellow mourner' },
        { target: 'egypt-set', type: 'family', label: 'Her husband and brother' },
        { target: 'egypt-osiris', type: 'family', label: 'Her brother, mourned and searched for' },
        { target: 'egypt-anubis', type: 'family', label: 'Mother of Anubis in some traditions' }
      ]
    },
    {
      id: 'egypt-set', name: 'Set', epithet: 'Lord of the Red Land · Storm and Disorder · Set-animal',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-set-storm',
      portrait: P('egypt-set-storm'), portraitPos: 'center 30%', ribbonColor: '#c4452e',
      origins: 'A son of Geb and Nut, and the god of the desert, storms, disorder and foreign lands, linked with the colour red. He is shown with the head of the “Set animal”, which has a long curved snout and tall squared ears and has never been matched to a real species. He killed his brother Osiris, yet he is also the god who defends Ra’s barque.',
      powers: ['Strength', 'Storms and the desert', 'Defending Ra’s barque against Apep', 'Disorder and foreign lands'],
      symbols: ['The Set animal', 'The colour red', 'The was sceptre'],
      family: { parents: 'Geb and Nut', siblings: 'Osiris, Isis and Nephthys', consorts: 'Nephthys', children: 'None fixed in the sources' },
      myths: [
        { title: 'The Murder of Osiris', summary: 'Set killed his brother Osiris. In Plutarch’s account he cut the body into pieces and scattered them, and Isis gathered them.' },
        { title: 'The Contest with Horus', summary: 'In the Contendings of Horus and Seth, Set and his nephew Horus fight for the throne of Osiris before the gods, in trials of strength and cunning lasting many years.' },
        { title: 'Spearing Apep', summary: 'Set stands at the prow of the sun barque and drives his spear into the serpent Apep, so the sun can rise.' }
      ],
      facts: ['The Set animal has never been identified with any real creature.', 'Set was not always a villain: some pharaohs took his name, such as Seti I, “man of Set”.', 'He is both the killer of Osiris and the guardian of Ra’s barque.'],
      counterparts: [
        { culture: 'Greek', name: 'Typhon & Ares', note: 'A storm of violence, and a god of war who is feared.' },
        { culture: 'Norse', name: 'Loki & Thor', note: 'A kin-killer of chaos, and a storm god who fights the serpent.' },
        { culture: 'Japanese', name: 'Susanoo', note: 'A storm god who rages, is exiled, and then kills the serpent.' }
      ],
      episode: ep('Set — The Storm Trial'),
      links: [
        { target: 'egypt-osiris', type: 'rival', label: 'Murdered his brother' },
        { target: 'egypt-horus', type: 'rival', label: 'Contended with him for the throne' },
        { target: 'egypt-apep', type: 'rival', label: 'Spears the serpent at the prow' },
        { target: 'egypt-nephthys', type: 'family', label: 'His wife and sister' },
        { target: 'egypt-ra', type: 'ally', label: 'Defends his barque each night' }
      ]
    },
    {
      id: 'egypt-horus', name: 'Horus', epithet: 'The Falcon · Lord of the Sky · The Living King',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-horus-set',
      portrait: P('egypt-horus-set'), portraitPos: '25% 30%', ribbonColor: '#d8a94a',
      origins: 'The son of Isis and Osiris, born after his father’s death. He is the god of kingship, the sky and protection, and the living pharaoh was Horus on earth.',
      powers: ['Kingship', 'The sky', 'Protection', 'The healing wedjat eye'],
      symbols: ['The falcon', 'The double crown of Upper and Lower Egypt', 'The wedjat eye'],
      family: { parents: 'Isis and Osiris', siblings: 'None named', consorts: 'Not fixed', children: 'The four sons of Horus, guardians of the canopic jars, in the funerary texts' },
      myths: [
        { title: 'Hidden in the Marshes', summary: 'Isis hid the infant Horus in the marshes so that Set could not find him.' },
        { title: 'The Contendings', summary: 'In the Contendings of Horus and Seth, the two fight for the throne of Osiris. In the struggle Horus loses an eye, and it is restored, by Hathor or by Thoth depending on the telling.' },
        { title: 'The Eye Restored', summary: 'The healed Eye of Horus, the wedjat, became a symbol of protection and wholeness, worn as an amulet.' }
      ],
      facts: ['The four sons of Horus guarded the organs in canopic jars.', 'The name Horus means “the distant one” or “the high one”.', 'The wedjat eye was used as a unit of fractions in Egyptian writing.'],
      counterparts: [
        { culture: 'Greek', name: 'Apollo & Perseus', note: 'A shining son who takes up a dangerous duty and wins his right.' },
        { culture: 'Norse', name: 'Víðarr', note: 'A son who avenges his father’s death against the beast that killed him.' },
        { culture: 'Japanese', name: 'Emperor Jimmu', note: 'A first king who descends from the sun and takes the throne.' }
      ],
      episode: ep('Horus & Set — The Contending Trial'),
      links: [
        { target: 'egypt-isis', type: 'family', label: 'His mother, who hid him' },
        { target: 'egypt-osiris', type: 'family', label: 'His father, avenged' },
        { target: 'egypt-set', type: 'rival', label: 'His uncle, and rival for the throne' },
        { target: 'egypt-thoth', type: 'ally', label: 'Restored his eye in some tellings' },
        { target: 'egypt-sphinx', type: 'counterpart', label: 'Worshipped at Giza as Horemakhet' }
      ]
    },
    {
      id: 'egypt-thoth', name: 'Thoth', epithet: 'The Scribe of the Gods · Lord of Moon and Measure',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-thoth',
      portrait: P('egypt-thoth'), portraitPos: 'center 30%', ribbonColor: '#8fc0d8',
      origins: 'The ibis-headed (sometimes baboon) god of writing, wisdom and the moon, worshipped especially at Hermopolis. He is the scribe of the gods, who keeps their record and measures time.',
      powers: ['Writing and knowledge', 'Magic', 'Measuring time by the moon', 'Keeping the record of the gods'],
      symbols: ['The ibis', 'The baboon', 'The scribal palette and reed pen', 'The lunar disk and crescent'],
      family: { parents: 'Varies by tradition', siblings: 'None named', consorts: 'Sometimes paired with Seshat; in some accounts husband of Ma’at', children: 'None fixed' },
      myths: [
        { title: 'Recording the Weighing', summary: 'At the weighing of the heart in the Hall of Two Truths, Thoth writes down the result for the gods.' },
        { title: 'The Eye of Horus', summary: 'Thoth is credited with restoring the Eye of Horus after the fight with Set, in some tellings.' },
        { title: 'Judge of the Contest', summary: 'In the Contendings of Horus and Seth, Thoth speaks and writes for the tribunal of the gods as they judge the two rivals.' }
      ],
      facts: ['The Greeks identified Thoth with Hermes, and called his city Hermopolis.', 'He was credited with the invention of writing.', 'The ibis and the baboon were both sacred to him, and mummified ibises were buried by the thousands.'],
      counterparts: [
        { culture: 'Greek', name: 'Hermes', note: 'The Greeks merged the two as Hermes Trismegistus.' },
        { culture: 'Norse', name: 'Odin', note: 'A god of runes and knowledge bought at a price.' },
        { culture: 'Japanese', name: 'Omoikane', note: 'A kami of thought and wisdom who advises the gods.' }
      ],
      episode: ep('Thoth — The Scribe Trial'),
      links: [
        { target: 'egypt-maat', type: 'ally', label: 'Sometimes her husband; he records her verdict' },
        { target: 'egypt-horus', type: 'ally', label: 'Restored his eye in some tellings' },
        { target: 'egypt-anubis', type: 'ally', label: 'Writes down what Anubis weighs' },
        { target: 'egypt-duat', type: 'ally', label: 'Scribe of the judgement' }
      ]
    },
    {
      id: 'egypt-sekhmet', name: 'Sekhmet', epithet: 'The Powerful One · Lioness of Memphis · Eye of Ra',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-sekhmet',
      portrait: P('egypt-sekhmet'), portraitPos: 'center 30%', ribbonColor: '#d8482e',
      origins: '“The powerful one”, a lioness goddess of Memphis and a fierce form of the Eye of Ra. She brings war, plague and destruction, but she was also a goddess of healing, and her priests were physicians.',
      powers: ['War and destruction', 'Plague', 'Healing', 'Acting as the Eye of Ra'],
      symbols: ['A lioness head', 'The sun disk with the uraeus', 'A red dress', 'The ankh'],
      family: { parents: 'Ra (the Eye of Ra)', siblings: 'Linked with the gentler lioness Bastet', consorts: 'Ptah', children: 'Nefertem in the Memphite triad' },
      myths: [
        { title: 'The Destruction of Mankind', summary: 'In the Book of the Heavenly Cow, Ra sends Sekhmet to punish humans who plotted against him. She kills until the fields run red.' },
        { title: 'The Red Beer', summary: 'Ra ordered beer dyed red to be poured out over the land. Sekhmet drank it, thinking it was blood, and fell asleep, and humankind was spared.' },
        { title: 'The Statues at Karnak', summary: 'Hundreds of statues of Sekhmet stand in the temple of Mut at Karnak, put up to appease her and ward off plague.' }
      ],
      facts: ['Her priests served as doctors and surgeons in ancient Egypt.', 'Hundreds of lioness statues of Sekhmet, many of them from the reign of Amenhotep III, were set up at Thebes, including in the temple of Mut.', 'Her name comes from the Egyptian word sekhem, “power”.'],
      counterparts: [
        { culture: 'Greek', name: 'Artemis & the Erinyes', note: 'A goddess of the hunt and of wrath, and vengeful spirits.' },
        { culture: 'Norse', name: 'Freyja', note: 'A goddess who is both lover and a lady of the slain.' },
        { culture: 'Japanese', name: 'Susanoo', note: 'A raging god who is held back and calmed.' }
      ],
      episode: ep('Sekhmet — The Red Beer Trial'),
      links: [
        { target: 'egypt-ra', type: 'family', label: 'Her father, whose Eye she is' },
        { target: 'egypt-sphinx', type: 'counterpart', label: 'Another lion of Egypt' },
        { target: 'egypt-thoth', type: 'counterpart', label: 'Both heal, by medicine and by word' }
      ]
    },
    {
      id: 'egypt-anubis', name: 'Anubis', epithet: 'Lord of the Necropolis · Jackal of Embalming',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'underworld', inTrials: true, trialJumpKey: 'egypt-duat-weighing',
      portrait: P('egypt-duat-weighing'), portraitPos: '55% 22%', ribbonColor: '#8a7a62',
      origins: 'The jackal god of embalming, known from the early dynastic period. He guards the dead and the necropolis, guides souls, and oversees mummification.',
      powers: ['Guarding the dead and the necropolis', 'Guiding souls', 'Overseeing mummification', 'Tending the scales'],
      symbols: ['A black jackal', 'The flail', 'The scales'],
      family: { parents: 'In some traditions, Osiris and Nephthys', siblings: 'None named', consorts: 'Not fixed', children: 'None' },
      myths: [
        { title: 'Embalming Osiris', summary: 'Anubis embalmed the body of Osiris, and became the patron of all embalmers.' },
        { title: 'Tending the Scales', summary: 'At the weighing of the heart, Anubis leads the dead into the Hall of Two Truths and tends the scales.' },
        { title: 'Guide of Souls', summary: 'He leads the dead through the Duat, and stands at the tomb to guard them.' }
      ],
      facts: ['Jackals prowled the desert edge where Egyptians buried their dead, and the god’s black colour is linked with embalming and with the fertile black earth of Egypt.', 'Anubis is the Greek form of his Egyptian name, Inpu.', 'He is known from earlier times than Osiris as a god of the dead.'],
      counterparts: [
        { culture: 'Greek', name: 'Hermes Psychopompos', note: 'A guide who leads souls to the underworld.' },
        { culture: 'Norse', name: 'Garmr', note: 'A hound at the gate of the dead.' },
        { culture: 'Japanese', name: 'Enma', note: 'A judge of the dead who weighs their deeds.' }
      ],
      episode: ep('The Duat — The Weighing Trial'),
      links: [
        { target: 'egypt-ammit', type: 'ally', label: 'Tends the scales beside her' },
        { target: 'egypt-maat', type: 'ally', label: 'Weighs hearts against her feather' },
        { target: 'egypt-thoth', type: 'ally', label: 'Thoth records the result' },
        { target: 'egypt-nephthys', type: 'family', label: 'His mother in some traditions' },
        { target: 'egypt-duat', type: 'ally', label: 'Guide of souls through it' }
      ]
    },
    {
      id: 'egypt-maat', name: 'Ma’at', epithet: 'Truth · Justice · The Feather of Order',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'god', inTrials: true, trialJumpKey: 'egypt-duat-weighing',
      portrait: P('egypt-duat-weighing'), portraitPos: '70% 22%', ribbonColor: '#e8e0c0',
      origins: 'The goddess and the principle of truth, justice and cosmic order. She keeps order against chaos (isfet), and is the standard against which the heart is judged.',
      powers: ['Keeping order against chaos', 'The standard of judgement', 'Truth and justice'],
      symbols: ['The ostrich feather, worn on her head'],
      family: { parents: 'Ra', siblings: 'None named', consorts: 'Sometimes paired with Thoth', children: 'None named' },
      myths: [
        { title: 'The Weighing of the Heart', summary: 'In the Hall of Two Truths the heart of the dead is placed on one pan of the scales and her feather on the other.' },
        { title: 'Offering Ma’at', summary: 'The pharaoh “offered Ma’at” to the gods, a ritual of giving back truth and order to those who gave it.' },
        { title: 'Daughter of Ra', summary: 'Ra sails by Ma’at, and it is by her order that the sun rises each day.' }
      ],
      facts: ['A dead person made the “negative confession”, listing 42 wrongs they had not done.', 'Her feather is the hieroglyph for her name.', 'Ma’at is the opposite of isfet, “chaos” or “wrongdoing”.'],
      counterparts: [
        { culture: 'Greek', name: 'Themis & Dike', note: 'Goddesses of divine law and justice.' },
        { culture: 'Norse', name: 'Urðr', note: 'A norn who keeps the well of fate and order.' },
        { culture: 'Japanese', name: 'Enma’s mirror', note: 'A mirror before the king of the dead that shows the truth of a life.' }
      ],
      episode: ep('The Duat — The Weighing Trial'),
      links: [
        { target: 'egypt-ra', type: 'family', label: 'Her father, whose order she is' },
        { target: 'egypt-thoth', type: 'ally', label: 'Sometimes her husband' },
        { target: 'egypt-anubis', type: 'ally', label: 'He weighs hearts against her feather' },
        { target: 'egypt-ammit', type: 'rival', label: 'Those who fail her feather are devoured' }
      ]
    },
    {
      id: 'egypt-ammit', name: 'Ammit', epithet: 'Devourer of the Dead · Eater of Hearts',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'beast', inTrials: true, trialJumpKey: 'egypt-duat-weighing',
      portrait: P('egypt-duat-weighing'), portraitPos: '18% 22%', ribbonColor: '#b0722e',
      origins: 'The devourer of the dead, who was not worshipped as a god. She waits beside the scales in the Book of the Dead and swallows hearts that fail the weighing, ending the soul’s chance of the afterlife.',
      powers: ['Devouring hearts that fail the weighing', 'Ending the soul’s hope of the afterlife'],
      symbols: ['A crocodile head', 'The forepart and mane of a lion', 'The hindpart of a hippopotamus'],
      family: { parents: 'Not named in the sources', siblings: 'None', consorts: 'None', children: 'None' },
      myths: [
        { title: 'Waiting by the Scales', summary: 'In the Book of the Dead, Ammit crouches beside the scales in the Hall of Two Truths. If the heart is heavier than the feather, she eats it.' },
        { title: 'The Second Death', summary: 'Her meal ends the dead person’s journey, so they cannot live again in the afterlife.' },
        { title: 'Three Deadly Beasts', summary: 'Her body joins the crocodile, the lion and the hippopotamus, the three animals most feared by Egyptians along the Nile.' }
      ],
      facts: ['Her name means “devourer” or “eater of the dead”.', 'She appears in vignettes of the weighing of the heart in the Book of the Dead, for example in the papyrus of Ani.', 'Ammit has no known cult or temple.'],
      counterparts: [
        { culture: 'Greek', name: 'Cerberus', note: 'A hound that keeps the dead in and bites those who try to leave.' },
        { culture: 'Norse', name: 'Níðhöggr', note: 'A dragon that gnaws on the dead at the roots of the world tree.' },
        { culture: 'Japanese', name: 'The Oni of Jigoku', note: 'Demons who punish the wicked dead.' }
      ],
      episode: ep('The Duat — The Weighing Trial'),
      links: [
        { target: 'egypt-anubis', type: 'ally', label: 'Waits beside the scales he tends' },
        { target: 'egypt-maat', type: 'rival', label: 'Eats the hearts that fail her feather' },
        { target: 'egypt-duat', type: 'ally', label: 'Waits in the Hall of Two Truths' }
      ]
    },
    {
      id: 'egypt-duat', name: 'The Duat', epithet: 'The Underworld · Hall of Two Truths · Realm of the Dead',
      cultureLabel: 'Egyptian',
      realm: 'egyptian', category: 'underworld', inTrials: true, trialJumpKey: 'egypt-duat-weighing',
      portrait: P('egypt-duat-weighing'), portraitPos: 'center 22%', ribbonColor: '#ffb45a',
      origins: 'The Egyptian underworld, the realm of the dead and the path of the sun’s night journey. It is a place of judgement and of the sun’s rebirth, with gates, caverns, a river and the Hall of Two Truths.',
      powers: ['Judgement of the dead', 'Rebirth of the sun', 'Keeping the night journey of Ra'],
      symbols: ['Gates and caverns', 'The river', 'The Hall of Two Truths', 'The scales'],
      family: { parents: 'Not applicable', siblings: 'None', consorts: 'None', children: 'None' },
      myths: [
        { title: 'The Night Journey of Ra', summary: 'Each night the sun god sails through the twelve hours of the Duat, past gates and through caverns, and is reborn at dawn.' },
        { title: 'The Weighing of the Heart', summary: 'In the Hall of Two Truths the heart is weighed against the feather of Ma’at. Anubis tends the scales, Thoth records the verdict, and Ammit devours a heart that is heavier than the feather.' },
        { title: 'The Book of the Dead', summary: 'Spells in the Book of the Dead guide the dead through the gates and past the guardians of the Duat.' }
      ],
      facts: ['The Duat is often written with a star in a circle.', 'The Book of the Dead is a set of spells, not one fixed book.', 'Ra meets Osiris in the Duat at the midnight hour in some texts.'],
      counterparts: [
        { culture: 'Greek', name: 'The Underworld of Hades', note: 'A realm of rivers, judges and a three-headed hound.' },
        { culture: 'Norse', name: 'Helheim', note: 'A cold realm of the dead under the world tree.' },
        { culture: 'Japanese', name: 'Yomi', note: 'The land of the dead that the living cannot return from unchanged.' }
      ],
      episode: ep('The Duat — The Weighing Trial'),
      links: [
        { target: 'egypt-anubis', type: 'ally', label: 'Guide of souls and keeper of the scales' },
        { target: 'egypt-thoth', type: 'ally', label: 'Records the verdict' },
        { target: 'egypt-ammit', type: 'ally', label: 'Devourer in the Hall of Two Truths' },
        { target: 'egypt-osiris', type: 'ally', label: 'Its king and judge' },
        { target: 'egypt-ra', type: 'ally', label: 'Crosses it each night' }
      ]
    }
  ];

  var ALIASES = {
    'egypt-ra-apep': 'egypt-ra', 'egypt-isis-osiris': 'egypt-isis', 'egypt-set-storm': 'egypt-set',
    'egypt-horus-set': 'egypt-horus', 'egypt-duat-weighing': 'egypt-duat'
  };

  var D = window.ISM_GRIMOIRE_DATA = window.ISM_GRIMOIRE_DATA || { realms: [], chapters: {} };
  D.chapters = D.chapters || {};
  D.aliases = D.aliases || {};
  for (var ak in ALIASES) { if (ALIASES.hasOwnProperty(ak)) D.aliases[ak] = ALIASES[ak]; }
  D.chapters.egyptian = {
    id: 'egyptian', title: 'Egyptian Chapter', subtitle: 'Gods, beasts & the dead of Giza, the Nile & the Duat', entries: entries,
    config: {
      featured: ['egypt-ra', 'egypt-osiris', 'egypt-isis', 'egypt-set', 'egypt-anubis', 'egypt-duat'],
      defaultBookmarks: ['egypt-ra', 'egypt-osiris', 'egypt-set', 'egypt-horus', 'egypt-anubis', 'egypt-duat'],
      bannerIds: ['egypt-ra', 'egypt-set', 'egypt-anubis', 'egypt-sekhmet'],
      defaultSelected: 'egypt-ra',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'gods', label: 'Gods', cats: ['god'] },
        { id: 'beasts', label: 'Beasts &amp; Guardians', cats: ['beast'] },
        { id: 'dead', label: 'Dead &amp; Judgement', cats: ['underworld'] }
      ],
      catLabels: { god: 'God', beast: 'Beast', underworld: 'Duat' },
      threadLayout: {
        desk: {
          'egypt-sphinx': [14, 10], 'egypt-ra': [38, 10], 'egypt-apep': [62, 10], 'egypt-set': [86, 10],
          'egypt-sekhmet': [14, 32], 'egypt-horus': [38, 32], 'egypt-isis': [62, 32], 'egypt-osiris': [86, 32],
          'egypt-nephthys': [24, 54], 'egypt-thoth': [50, 54], 'egypt-maat': [76, 54],
          'egypt-anubis': [24, 76], 'egypt-ammit': [50, 76], 'egypt-duat': [76, 76]
        },
        phone: ['egypt-ra', 'egypt-apep', 'egypt-set', 'egypt-sphinx', 'egypt-sekhmet', 'egypt-horus', 'egypt-isis', 'egypt-osiris', 'egypt-nephthys', 'egypt-thoth', 'egypt-anubis', 'egypt-maat', 'egypt-ammit', 'egypt-duat']
      }
    }
  };

  D.realms = D.realms || [];
  var er = null;
  for (var i = 0; i < D.realms.length; i++) { if (D.realms[i].id === 'egyptian') { er = D.realms[i]; break; } }
  if (er) { er.unlocked = true; er.subtitle = 'Giza & the Duat'; er.accent = '#FFB45A'; }
  else { D.realms.push({ id: 'egyptian', name: 'Egyptian', subtitle: 'Giza & the Duat', unlocked: true, accent: '#FFB45A' }); }
})();
