/* Iron Saga Myths — The Cursed Grimoire · Greek chapter data.
   Classic script. Sets window.ISM_GRIMOIRE_DATA. */
(function () {
  'use strict';
  var EP = 'https://www.tiktok.com/@ironsagamyths';
  function ep(title) { return { title: title, url: EP, available: false }; }
  function P(n) { return 'grimoire/assets/portraits/' + n + '.webp'; }
  function S(n) { return 'assets/desktop/scene-' + n + '.webp'; }

  var entries = [
    {
      id: 'zeus', frame: { src: 'portrait', box: [0.25, 0.17, 0.78, 0.66] }, name: 'Zeus', epithet: 'King of Olympus · Wielder of the Thunderbolt',
      realm: 'greek', category: 'olympian', inTrials: true, trialJumpKey: 'zeus',
      portrait: P('zeus'), portraitPos: 'center 18%', ribbonColor: '#e0b24a',
      origins: 'Youngest son of the Titans Cronus and Rhea, hidden in a Cretan cave so his father could not swallow him like the others. He grew up on goat’s milk and the clash of bronze shields, then freed his siblings and broke the Titans in a ten-year war. When the brothers drew lots for the world, Zeus took the sky and the sovereignty of gods and men.',
      powers: ['Lightning and the thunderbolt', 'Sovereignty over gods and mortals', 'Storm, rain and the open sky', 'Oaths, hospitality and justice', 'Shapeshifting'],
      symbols: ['Thunderbolt', 'Eagle', 'Oak', 'The aegis', 'Bull'],
      family: { parents: 'Cronus and Rhea', siblings: 'Hestia, Demeter, Hera, Hades, Poseidon', consorts: 'Hera (queen), Metis, Themis, Leto, Demeter, Mnemosyne, Semele, Danaë and many more', children: 'Athena, Apollo, Artemis, Hermes, Dionysus, Persephone, Perseus, Heracles, Ares, Hephaestus' },
      myths: [
        { title: 'The War of the Titans', summary: 'Zeus freed the Cyclopes and the hundred-handed Hecatoncheires from Tartarus. In thanks they forged him the thunderbolt, and the sky itself burned until Cronus and his kin were chained below the earth.' },
        { title: 'The Storm Beneath Etna', summary: 'Typhon, the hundred-headed storm-beast of Gaia, nearly unmade Olympus and tore out Zeus’s sinews. Hermes stole them back, and Zeus buried the monster beneath Mount Etna, where he still breathes fire.' },
        { title: 'The Death of Semele', summary: 'Tricked by Hera, the mortal Semele begged to see Zeus in his true form. His lightning consumed her, and he sewed her unborn child, Dionysus, into his own thigh to carry him to term.' }
      ],
      facts: ['His oldest oracle at Dodona listened to the wind in a sacred oak, and the priests read the rustling of its leaves.', 'The colossal ivory-and-gold statue of Zeus at Olympia, by Phidias, was counted among the Seven Wonders of the ancient world.', 'He was also Zeus Xenios, protector of strangers. Insulting a guest was an offence against him.'],
      counterparts: [
        { culture: 'Roman', name: 'Jupiter', note: 'Same thunder, same eagle. Rome’s king of gods with the state oath sworn in his name.' },
        { culture: 'Norse', name: 'Odin and Thor', note: 'Odin holds the sovereignty and the wisdom; Thor carries the storm and the hammer.' },
        { culture: 'Mesopotamian', name: 'Enlil', note: 'Lord of wind and air, who holds the Tablet of Destinies and decides the fate of the world.' }
      ],
      episode: ep('Zeus — The Thunder Throne'),
      links: [
        { target: 'hera', type: 'family', label: 'Sister-wife and jealous queen' },
        { target: 'poseidon', type: 'family', label: 'Brother who rules the seas' },
        { target: 'cronus', type: 'rival', label: 'Overthrew his Titan father' },
        { target: 'prometheus', type: 'rival', label: 'Chained the fire-thief' },
        { target: 'athena', type: 'family', label: 'Daughter born from his skull' }
      ]
    },
    {
      id: 'poseidon', frame: { src: 'portrait', box: [0.27, 0.1, 0.8, 0.68] }, name: 'Poseidon', epithet: 'Earth-Shaker · Lord of the Sea',
      realm: 'greek', category: 'olympian', inTrials: true, trialJumpKey: 'poseidon',
      portrait: P('poseidon'), portraitPos: 'center 18%', ribbonColor: '#3f9fc9',
      origins: 'Second-born son of Cronus, swallowed whole and vomited back to the light when Zeus freed his siblings. In the division of the cosmos he drew the sea. Greeks feared him as much as they honoured him, because the same hand that stilled the waves also split the ground beneath their cities.',
      powers: ['Seas, storms and shipwreck', 'Earthquakes', 'Horses', 'Springs and fresh water', 'Command of sea-monsters'],
      symbols: ['Trident', 'Horse', 'Bull', 'Dolphin', 'Pine and the sea-wave'],
      family: { parents: 'Cronus and Rhea', siblings: 'Hestia, Demeter, Hera, Hades, Zeus', consorts: 'Amphitrite; Medusa, Demeter and many nymphs', children: 'Triton, Polyphemus, Pegasus and Chrysaor, Theseus (in some tellings), Orion' },
      myths: [
        { title: 'The Contest for Athens', summary: 'Poseidon struck the Acropolis and a salt spring welled up. Athena offered an olive tree, and the Athenians judged her gift the better. Furious, he flooded the Attic plain.' },
        { title: 'The Wrath Against Odysseus', summary: 'When Odysseus blinded the Cyclops Polyphemus, Poseidon’s son, the sea god spent ten years wrecking his road home, until every ship and every man was lost.' },
        { title: 'The Walls of Troy', summary: 'Condemned to serve the Trojan king Laomedon, Poseidon raised the city’s walls with Apollo. Laomedon refused payment, and the sea god sent a sea-monster against Troy.' }
      ],
      facts: ['Linear B tablets from Mycenaean Pylos record offerings to Poseidon on a grand scale, hinting that he outranked Zeus in some of the oldest Greek worship.', 'He was Hippios, “of horses”: by legend he struck a rock with his trident and a horse leapt out.', 'Sailors threw sacrifices into the waves before voyages, and the temple at Cape Sounion still faces the sea.'],
      counterparts: [
        { culture: 'Roman', name: 'Neptune', note: 'Took the trident and the sea. Rome honoured him with the Neptunalia in midsummer drought.' },
        { culture: 'Norse', name: 'Njörðr', note: 'Lord of the shore and sea-wind, called on by sailors and fishermen.' },
        { culture: 'Mesopotamian', name: 'Enki (Ea)', note: 'Lord of the Abzu, the freshwater deep beneath the earth.' }
      ],
      episode: ep('Poseidon — The Earth-Shaker'),
      links: [
        { target: 'zeus', type: 'family', label: 'Brother and sovereign of the sky' },
        { target: 'hades', type: 'family', label: 'Brother, third of the lot-drawers' },
        { target: 'athena', type: 'rival', label: 'Lost Athens to her olive tree' },
        { target: 'medusa', type: 'family', label: 'Lover and sire of Pegasus' },
        { target: 'cronus', type: 'family', label: 'Swallowed child of the Titan king' }
      ]
    },
    {
      id: 'athena', name: 'Athena', epithet: 'Grey-Eyed Goddess · Strategist of War and Wisdom',
      realm: 'greek', category: 'olympian', inTrials: true, trialJumpKey: 'athena',
      portrait: S('athena'), portraitPos: 'center 25%', ribbonColor: '#9aa9b8',
      origins: 'Zeus swallowed her mother, the Titaness Metis, when a prophecy said her child would surpass him. Athena burst from his skull fully armed with a war cry that shook heaven. She is the disciplined side of war, the strategy, the craft and the city, as opposed to the blind frenzy of Ares.',
      powers: ['Strategic warfare', 'Wisdom and cunning counsel', 'Weaving, craft and invention', 'Guardianship of cities, especially Athens', 'Patronage of heroes'],
      symbols: ['Owl', 'Olive tree', 'Aegis and Gorgoneion', 'Spear and helm', 'Serpent'],
      family: { parents: 'Zeus and Metis', siblings: 'Half-sister of Apollo, Artemis, Hermes, Ares, Persephone and more', consorts: 'None. Eternally maiden (Parthenos)', children: 'None. Erichthonios, the Athenian king, was fostered by her' },
      myths: [
        { title: 'The Birth from the Skull', summary: 'Zeus’s head split with agony, and Hephaestus’s axe opened it. Athena stepped out in full armour and her shout made the sea boil and the sky stop turning.' },
        { title: 'Arachne', summary: 'A mortal weaver claimed her skill surpassed the goddess’s. Athena wove the gods’ glory into her own tapestry, Arachne wove their crimes into hers, and the goddess tore it to shreds. Arachne hanged herself, and was remade as a spider.' },
        { title: 'The Hand Behind the Heroes', summary: 'Athena stood by Perseus when he hunted Medusa, by Heracles at his labours, and by Odysseus across a decade of wandering. She gave them tools, cunning and the nerve to finish.' }
      ],
      facts: ['The Parthenon, her temple on the Acropolis, once held a forty-foot gold-and-ivory statue of Athena Parthenos.', 'Her epithet Glaukopis is usually translated “grey-eyed” or “owl-eyed”. The owl was stamped on Athenian silver coins.', 'Every four years the Panathenaia festival carried a newly woven robe up to her ancient olive-wood statue.'],
      counterparts: [
        { culture: 'Roman', name: 'Minerva', note: 'Goddess of wisdom and craft, worshipped on the Capitoline alongside Jupiter and Juno.' },
        { culture: 'Egyptian', name: 'Neith', note: 'Weaver and war goddess whom the Greeks identified with Athena at Sais.' },
        { culture: 'Mesopotamian', name: 'Inanna (Ishtar)', note: 'Shares the warrior aspect, though without Athena’s restraint.' }
      ],
      episode: ep('Athena — The Grey-Eyed Strategist'),
      links: [
        { target: 'zeus', type: 'family', label: 'Father, and her birth from his skull' },
        { target: 'poseidon', type: 'rival', label: 'Won Athens in the olive contest' },
        { target: 'medusa', type: 'rival', label: 'Cursed the Gorgon, wears her face' },
        { target: 'perseus', type: 'ally', label: 'Armed and guided the Gorgon-slayer' },
        { target: 'ares', type: 'rival', label: 'Strategy against bloodlust' }
      ]
    },
    {
      id: 'medusa', name: 'Medusa', epithet: 'The Gorgon · Whose Gaze Turns Men to Stone',
      realm: 'greek', category: 'monster', inTrials: true, trialJumpKey: 'medusa',
      portrait: S('medusa'), portraitPos: 'center 25%', ribbonColor: '#6fb06a',
      origins: 'The only mortal of the three Gorgon sisters, daughters of the sea-deities Phorcys and Ceto. Hesiod makes her a monster from birth. Ovid, centuries later, tells of a beautiful priestess ravaged by Poseidon in Athena’s own temple, and punished by the goddess instead of the god.',
      powers: ['Petrifying gaze', 'Venomous serpent hair', 'Wings of gold', 'Blood that heals or kills', 'Mother of Pegasus and Chrysaor'],
      symbols: ['Serpents', 'The Gorgoneion', 'Mirror-bright shield', 'Pegasus', 'Bronze hands and boar tusks'],
      family: { parents: 'Phorcys and Ceto', siblings: 'Stheno and Euryale (immortal Gorgons); the Graeae and Echidna', consorts: 'Poseidon', children: 'Pegasus and Chrysaor, born from her severed neck' },
      myths: [
        { title: 'The Curse in the Temple', summary: 'In Ovid’s telling, Poseidon violates Medusa inside Athena’s sanctuary. Athena, unable or unwilling to punish him, turns Medusa’s hair into snakes and her gaze into death.' },
        { title: 'Perseus and the Reflection', summary: 'Perseus came to her island of statues with a polished shield, winged sandals and an adamantine sickle. He watched her only in the bronze, struck off her head and fled while her sisters woke.' },
        { title: 'The Children of the Wound', summary: 'From her severed neck sprang the winged horse Pegasus and the giant Chrysaor. Her blood was split between healing and poison, and the goddess Athena used both.' }
      ],
      facts: ['The earliest Gorgon faces are monstrous and grinning, not beautiful. The tragic beauty comes much later.', 'Athena placed the severed head on her aegis. The Gorgoneion was carved on shields, doorways and rooftops to turn evil away.', 'According to Euripides, Athena took two drops of Medusa’s blood. One could raise the dead, the other kill instantly.'],
      counterparts: [
        { culture: 'Mesopotamian', name: 'Humbaba', note: 'The forest guardian slain by Gilgamesh, whose coiled, grimacing face resembles the Gorgoneion.' },
        { culture: 'Egyptian', name: 'Wadjet', note: 'The rearing cobra goddess whose gaze burns the enemies of the pharaoh.' },
        { culture: 'Japanese', name: 'Jorōgumo', note: 'A spider-woman who lures men with beauty and binds them.' }
      ],
      episode: ep('Medusa — The Stone Gaze'),
      links: [
        { target: 'athena', type: 'rival', label: 'Cursed her, then wore her head' },
        { target: 'perseus', type: 'rival', label: 'Beheaded her by reflection' },
        { target: 'poseidon', type: 'family', label: 'Father of Pegasus and Chrysaor' }
      ]
    },
    {
      id: 'hecate', name: 'Hecate', epithet: 'Keeper of the Threshold · Lady of the Crossroads',
      realm: 'greek', category: 'titan', inTrials: true, trialJumpKey: 'hecate',
      portrait: S('hecate'), portraitPos: 'center 25%', ribbonColor: '#3fb8a8', frame: { alt: P('hecate') },
      origins: 'In Hesiod’s Theogony Hecate is a Titaness, the daughter of Perses and Asteria, and Zeus honoured her above all the other Titans: he left her the share of earth, sea and starry sky she already held and gave her power over every threshold where one world meets another. She keeps the doorways, the roads that fork in three, and the paths between the living and the dead, and she walks them at night with burning torches and black hounds.',
      powers: ['Guardianship of thresholds, doorways and crossroads', 'Torchlight that guides through the dark', 'Passage between the living and the dead', 'Witchcraft and night-time rites', 'A share in earth, sea and starry sky'],
      symbols: ['Twin torches', 'The iron key', 'Black hounds', 'The three-way crossroads', 'The moon'],
      family: { parents: 'Perses and Asteria', siblings: 'None recorded in Hesiod', consorts: 'None recorded', children: 'Scylla in some later traditions' },
      myths: [
        { title: 'Honoured by Zeus', summary: 'Hesiod praises Hecate as the one Titan Zeus did not strip of her honours. She kept her share of earth, sea and starry sky and was given a hand in victory, in the fortunes of mortals and in the blessing of those who call on her.' },
        { title: 'The Search for Persephone', summary: 'When Persephone was taken below, Hecate heard her cry from her cave. She lit twin torches and went to Demeter, and the two searched the world together. After the truth came out, she became Persephone’s companion and escort between the upper world and the dark.' },
        { title: 'Medea at the Crossroads', summary: 'Medea, Hecate’s priestess, invoked the goddess at the crossroads by night. In the Argonautica she prepares Jason with Hecate’s rites and a charm against fire and iron, so that he could yoke the bulls of Aeëtes.' }
      ],
      facts: ['Greeks set small shrines and three-faced images of Hecate where roads met, and left offerings there at the dark of the moon, a meal known as Hecate’s supper.', 'Dogs were sacred to her, and a dog’s howl in the night was taken as a sign that she was passing by.', 'She is one of the few figures of the old poems who stands with both the living and the dead, and her torches are the light that leads Persephone to and from the underworld.'],
      counterparts: [
        { culture: 'Roman', name: 'Trivia', note: 'Her Roman name, “three roads”: the goddess of the crossroads, honoured with three-faced shrines.' },
        { culture: 'Egyptian', name: 'Isis', note: 'Hellenistic magical texts often pair or blend Isis with Hecate as mistress of magic and of the road between worlds.' },
        { culture: 'Japanese', name: 'Dōsojin', note: 'Guardian kami of roadsides, boundaries and crossroads who watch over travellers on their way.' }
      ],
      episode: ep('Hecate — Keeper of the Threshold'),
      links: [
        { target: 'persephone', type: 'ally', label: 'Torchbearer and companion of the queen' },
        { target: 'demeter', type: 'ally', label: 'Lit her search with twin torches' },
        { target: 'hades', type: 'ally', label: 'Walks the border of his dominion' },
        { target: 'zeus', type: 'ally', label: 'Honoured by him above the Titans' },
        { target: 'charon', type: 'ally', label: 'Guides the dead toward the river' },
        { target: 'cerberus', type: 'ally', label: 'Black hounds at the threshold' }
      ]
    },
    {
      id: 'charon', frame: { box: [0.3, 0.2, 0.5, 0.6] }, name: 'Charon', epithet: 'Ferryman of the Dead · Keeper of the Styx Crossing',
      realm: 'greek', category: 'underworld', inTrials: true, trialJumpKey: 'styx',
      portrait: S('styx'), portraitPos: 'center 30%', ribbonColor: '#7a8fa6',
      origins: 'Son of Erebus (darkness) and Nyx (night). He does not rule the dead. He is a boatman, thin and filthy in the old stories, who poles the shades across the river of the underworld for a coin. Without burial and payment, a soul is left on the near bank to wander.',
      powers: ['Passage across the boundary of death', 'Judgment of who may cross', 'Command of the river boat', 'Resistance to the living'],
      symbols: ['The boat', 'The obol coin', 'The oar and pole', 'Hooded cloak', 'The grey river'],
      family: { parents: 'Erebus and Nyx', siblings: 'Thanatos, Hypnos, the Moirai, Nemesis, Eris and the other children of Night', consorts: 'None recorded', children: 'None recorded' },
      myths: [
        { title: 'The Price of Passage', summary: 'Greeks buried their dead with a coin in the mouth, the fare for Charon. Souls without a burial wandered the shore for a hundred years before he would take them.' },
        { title: 'Heracles Pays No Toll', summary: 'Heracles came for Cerberus and stared down the ferryman until he took him across without payment. Charon was punished by Hades with a year in chains for ferrying a living man.' },
        { title: 'Orpheus Sings', summary: 'Orpheus charmed Charon, Cerberus and the Furies with his lyre, and was allowed through to plead for the return of Eurydice.' }
      ],
      facts: ['Charon is absent from Homer. He first appears in later epic and becomes familiar through Greek vase-painting and Aristophanes.', 'Psyche was given two coins, one for each crossing, when sent to fetch an ointment from Persephone.', 'Some Greek graves hold the obol in the mouth, others in the hand.'],
      counterparts: [
        { culture: 'Mesopotamian', name: 'Urshanabi', note: 'The boatman of the waters of death who ferries Gilgamesh to Utnapishtim.' },
        { culture: 'Egyptian', name: 'Aken', note: 'Ferryman of the Duat who carries Ra’s solar boat and the dead.' },
        { culture: 'Japanese', name: 'Datsue-ba', note: 'The hag at the Sanzu River who strips the dead of their clothes before the crossing.' }
      ],
      episode: ep('Charon — The River Styx'),
      links: [
        { target: 'hades', type: 'ally', label: 'Boatman in the Lord’s service' },
        { target: 'cerberus', type: 'ally', label: 'Fellow warden of the gate' },
        { target: 'hermes', type: 'ally', label: 'Guide who hands over the dead' }
      ]
    },
    {
      id: 'cerberus', name: 'Cerberus', epithet: 'The Hound of Hades · Warden of the Gate',
      realm: 'greek', category: 'underworld', group: 'creatures', inTrials: true, trialJumpKey: 'cerberus',
      portrait: S('cerberus'), portraitPos: 'center 30%', ribbonColor: '#d1572f',
      origins: 'Offspring of the monsters Typhon and Echidna, and brother to the Hydra, the Chimera and Orthrus. Hesiod gives him fifty heads; later poets settle on three. He guards the gate of the underworld, and the rule is simple: all may enter, none may leave.',
      powers: ['Guardian of the dead', 'Three heads, multiple senses', 'Serpent tail and mane', 'Venomous bite', 'Hypnotic dread'],
      symbols: ['Three heads', 'Serpent tail', 'Bronze chain', 'Honey cake', 'Aconite flower'],
      family: { parents: 'Typhon and Echidna', siblings: 'Orthrus, the Lernaean Hydra, the Chimera', consorts: 'None recorded', children: 'None recorded' },
      myths: [
        { title: 'The Twelfth Labour', summary: 'Eurystheus ordered Heracles to bring Cerberus up alive. Hades granted it if Heracles used no weapons. Wrestled into submission, the hound was dragged to the surface, shown to the king, and returned.' },
        { title: 'The Honey Cake', summary: 'Aeneas’s Sibyl and Psyche both drugged or distracted the hound with a honey cake. A small gift for an unsleeping guard.' },
        { title: 'Orpheus’s Lullaby', summary: 'The musician’s lyre lulled all three heads to sleep long enough for him to walk past.' }
      ],
      facts: ['In legend, spit from Cerberus fell upon the earth as Heracles dragged him up, and grew into the poisonous flower aconite.', 'Hesiod’s fifty heads were gradually trimmed to three in art. Some vases show him with two and a serpent head on the tail.', 'The Greeks described him fawning on newcomers and devouring any who tried to leave.'],
      counterparts: [
        { culture: 'Norse', name: 'Garmr', note: 'The blood-stained hound at the gate of Hel, who howls at Ragnarök.' },
        { culture: 'Egyptian', name: 'Ammit', note: 'The devourer of hearts who waits beneath the scales of judgment.' }
      ],
      episode: ep('Cerberus — The Three-Headed Warden'),
      links: [
        { target: 'hades', type: 'ally', label: 'Faithful hound of the king' },
        { target: 'charon', type: 'ally', label: 'Fellow guardian at the river' },
        { target: 'persephone', type: 'ally', label: 'Guards the queen’s dominion' }
      ]
    },
    {
      id: 'hades', name: 'Hades', epithet: 'Lord of the Dead · Unseen One',
      realm: 'greek', category: 'underworld', inTrials: true, trialJumpKey: 'hades',
      portrait: S('hades'), portraitPos: 'center 25%', ribbonColor: '#8a4cb8',
      origins: 'Eldest son of Cronus, swallowed first and freed last. In the division of the world he drew the underworld, and with it the kingdom of the dead. He is not Death itself (that is Thanatos) and he is not the Devil. He is a severe, just and wealthy king who never leaves his realm.',
      powers: ['Dominion over the dead', 'Wealth of the earth and its metals', 'Invisibility through the Helm of Darkness', 'Binding of souls', 'Control of the gates of the underworld'],
      symbols: ['Helm of Darkness', 'Bident', 'Cypress and black poplar', 'Cornucopia', 'Cerberus and black horses'],
      family: { parents: 'Cronus and Rhea', siblings: 'Hestia, Demeter, Hera, Poseidon, Zeus', consorts: 'Persephone', children: 'Often none. Some later sources name Macaria, Melinoe and Zagreus' },
      myths: [
        { title: 'The Helm in the War', summary: 'In the war with the Titans, the Cyclopes gave Hades the helm that makes its wearer unseen. He slipped into the enemy camp and stole their weapons.' },
        { title: 'The Abduction of Persephone', summary: 'Hades rose from a chasm in a golden chariot and seized the young goddess as she gathered flowers. Her mother’s grief starved the earth until Zeus ordered her return, but the pomegranate seeds she had eaten bound her to him for a season each year.' },
        { title: 'The Bargain of Orpheus', summary: 'Moved by Orpheus’s song, Hades allowed Eurydice to follow him to the surface on one condition: that he not look back. He did, and she was lost again.' }
      ],
      facts: ['He was so feared that his name was seldom spoken. People said Plouton (the Rich One) or simply “the Host of Many”.', 'Hades received black sheep, sacrificed at night with the offering’s head turned down to the earth.', 'The temple at Elis opened once a year and only the priest could enter.'],
      counterparts: [
        { culture: 'Roman', name: 'Pluto (Dis Pater)', note: 'The wealthy lord below, whose name means riches.' },
        { culture: 'Egyptian', name: 'Osiris', note: 'Resurrected king and judge of the dead in the Duat.' },
        { culture: 'Norse', name: 'Hel', note: 'Queen of the realm that bears her name, receiving those who die of sickness and age.' }
      ],
      episode: ep('Hades — The Throne Below'),
      links: [
        { target: 'persephone', type: 'family', label: 'Stolen bride, queen of the dead' },
        { target: 'zeus', type: 'family', label: 'Brother who granted the lot' },
        { target: 'demeter', type: 'rival', label: 'Took her daughter into the dark' },
        { target: 'cerberus', type: 'ally', label: 'Keeper of his gate' },
        { target: 'charon', type: 'ally', label: 'Ferryman of his river' }
      ]
    },
    {
      id: 'hera', name: 'Hera', epithet: 'Queen of Olympus · Guardian of Marriage',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('hera'), portraitPos: 'center 20%', ribbonColor: '#7f4fb0',
      origins: 'Daughter of Cronus and Rhea and sister to Zeus, swallowed and freed like all of them. Zeus courted her by turning into a drenched, shivering cuckoo, and she warmed it against her breast. Once enthroned as queen, she became the goddess of marriage, women and the legal bond of the household.',
      powers: ['Marriage and fidelity', 'Women and childbirth', 'Royal authority', 'Divine vengeance', 'Renewing her virginity in spring waters'],
      symbols: ['Peacock', 'Cow', 'Pomegranate', 'Diadem and sceptre', 'Cuckoo'],
      family: { parents: 'Cronus and Rhea', siblings: 'Hestia, Demeter, Hades, Poseidon, Zeus', consorts: 'Zeus', children: 'Ares, Hephaestus, Hebe, Eileithyia' },
      myths: [
        { title: 'The Cuckoo and the Queen', summary: 'Zeus took the form of a bedraggled cuckoo in a storm. Hera cradled the bird and it became a god. She would not marry him until he promised her the marriage rites.' },
        { title: 'Io and the Hundred-Eyed Watchman', summary: 'Zeus changed his lover Io into a white heifer to hide her. Hera demanded her as a gift and set Argus Panoptes to guard her. Hermes lulled him asleep and killed him, and Hera set his hundred eyes in the peacock’s tail.' },
        { title: 'The Persecution of Heracles', summary: 'Her hatred for Zeus’s mortal son drove her to afflict him with madness and the Twelve Labours. His name means “Hera’s glory”, a grim joke on the wrongs she did him.' }
      ],
      facts: ['The Heraion at Olympia predates the temple of Zeus there, and women held their own foot-race, the Heraia, in her honour.', 'Her great cult centres were Argos and Samos.', 'Many of her myths depict her pursuing Zeus’s lovers and their offspring, the divine enforcement of a broken oath.'],
      counterparts: [
        { culture: 'Roman', name: 'Juno', note: 'Queen of the gods, protector of women and of the Roman state.' },
        { culture: 'Norse', name: 'Frigg', note: 'Wife of Odin and the knowing queen of Asgard, guardian of marriage and home.' },
        { culture: 'Egyptian', name: 'Isis', note: 'Throne-goddess and the model of the faithful, powerful consort.' }
      ],
      episode: ep('Hera — The Queen’s Vengeance'),
      links: [
        { target: 'zeus', type: 'family', label: 'Brother, husband and king' },
        { target: 'ares', type: 'family', label: 'Mother of the war-god' },
        { target: 'hephaestus', type: 'family', label: 'Mother who cast him from Olympus' },
        { target: 'dionysus', type: 'rival', label: 'Drove the child of Semele mad' }
      ]
    },
    {
      id: 'apollo', name: 'Apollo', epithet: 'The Far-Shooter · God of Light, Prophecy and the Lyre',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('apollo'), portraitPos: 'center 20%', ribbonColor: '#e8c35a',
      origins: 'Son of Zeus and the Titaness Leto, born on the floating island of Delos after Hera barred her from every other land. He is the god of clear light and clean order, of prophecy, of music and of the plague that falls like arrows. He is beautiful and exact, and his anger is as precise as his aim.',
      powers: ['Prophecy and the Delphic Oracle', 'Music and poetry', 'Archery', 'Healing and plague', 'Light and order'],
      symbols: ['Lyre', 'Silver bow', 'Laurel', 'Raven', 'Swan and dolphin'],
      family: { parents: 'Zeus and Leto', siblings: 'Artemis (twin), Athena, Hermes, Ares, Dionysus, Persephone and more half-siblings', consorts: 'Cassandra, Coronis, Daphne (pursued), Hyacinthus (beloved)', children: 'Asclepius, Orpheus (in some traditions), Aristaeus, Ion' },
      myths: [
        { title: 'The Slaying of Python', summary: 'Days old, or four days, depending on the poet, Apollo hunted the great serpent Python and killed it at the foot of Mount Parnassus. He founded his oracle on the spot and took the Pythia as his voice.' },
        { title: 'Daphne', summary: 'Mocking Eros’s bow, Apollo was struck by a golden arrow of desire. The nymph Daphne, hit with a leaden arrow of revulsion, fled him, and her father transformed her into a laurel. Apollo took the tree as his sacred emblem.' },
        { title: 'Marsyas', summary: 'The satyr Marsyas challenged him to a musical contest, losing when Apollo played his lyre upside down. The god had him flayed alive for his hubris.' }
      ],
      facts: ['Carved above the Temple of Apollo at Delphi were the maxims “Know thyself” and “Nothing in excess”.', 'In the Iliad his arrows spread plague through the Greek camp for nine days after Agamemnon insults his priest.', 'The Romans adopted Apollo without changing his name, one of the few Greek gods they did not rename.'],
      counterparts: [
        { culture: 'Roman', name: 'Apollo', note: 'The only major Greek god Rome took without a new name, building his first temple in 431 BCE.' },
        { culture: 'Egyptian', name: 'Horus', note: 'Falcon of the sky, whose eye is the sun. Greeks called Horus Apollo.' },
        { culture: 'Norse', name: 'Baldr', note: 'Radiant and beloved, a god of light whose death shadows the world.' }
      ],
      episode: ep('Apollo — The Far-Shooter'),
      links: [
        { target: 'artemis', type: 'family', label: 'Twin sister and fellow archer' },
        { target: 'zeus', type: 'family', label: 'Father and source of his prophecies' },
        { target: 'hermes', type: 'ally', label: 'Traded the lyre for his stolen cattle' },
        { target: 'dionysus', type: 'ally', label: 'Shared Delphi through the seasons' }
      ]
    },
    {
      id: 'artemis', name: 'Artemis', epithet: 'Lady of the Wild · Huntress of the Silver Bow',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('artemis'), portraitPos: 'center 20%', ribbonColor: '#c8cfd8',
      origins: 'Twin sister of Apollo, born first on Delos and then midwife to her own brother. At three years old she asked Zeus to grant her eternal maidenhood, a silver bow and a band of nymphs. She is the keeper of wild places, the guardian of girls and the goddess whose arrows bring a sudden, gentle death.',
      powers: ['The hunt and wild animals', 'The moon and night', 'Childbirth and young girls', 'Sudden death by arrow', 'Protection of the wilderness'],
      symbols: ['Silver bow', 'Stag', 'Crescent moon', 'Cypress', 'Hunting hounds and the she-bear'],
      family: { parents: 'Zeus and Leto', siblings: 'Apollo (twin), Athena, Hermes, Ares and more', consorts: 'None. Sworn virgin (Parthenos)', children: 'None' },
      myths: [
        { title: 'Actaeon', summary: 'The hunter Actaeon stumbled on Artemis bathing and she turned him into a stag. His own hounds failed to recognise him and tore him apart.' },
        { title: 'Callisto', summary: 'A nymph of her retinue broke her vow of chastity, in some tales by Zeus’s trick, and was turned into a bear. Zeus finally set her among the stars as Ursa Major.' },
        { title: 'Iphigenia at Aulis', summary: 'Becalmed by Artemis’s anger at Agamemnon, the Greek fleet could only sail if he sacrificed his daughter. In some versions the goddess swapped the girl for a deer at the last second and spirited her away.' }
      ],
      facts: ['The Temple of Artemis at Ephesus was one of the Seven Wonders of the ancient world, burned in 356 BCE the night Alexander the Great was born.', 'At Brauron, young Athenian girls played “bears” in her sanctuary in a rite of passage before marriage.', 'Although a virgin, she presided over childbirth, a role she said she took after her own mother’s labour.'],
      counterparts: [
        { culture: 'Roman', name: 'Diana', note: 'Goddess of the hunt, the moon and the woods, with a great grove at Nemi.' },
        { culture: 'Egyptian', name: 'Bastet', note: 'Herodotus equated the cat goddess of Bubastis with Artemis.' },
        { culture: 'Norse', name: 'Skaði', note: 'Ski-goddess and huntress of the high mountains, bow in hand.' }
      ],
      episode: ep('Artemis — The Huntress'),
      links: [
        { target: 'apollo', type: 'family', label: 'Twin brother of sun and moon' },
        { target: 'zeus', type: 'family', label: 'Father who granted her wishes' },
        { target: 'aphrodite', type: 'rival', label: 'Rival patrons in the tale of Hippolytus' }
      ]
    },
    {
      id: 'ares', name: 'Ares', epithet: 'God of War · Bane of Mortals',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('ares'), portraitPos: 'center 20%', ribbonColor: '#b83a28',
      origins: 'Son of Zeus and Hera, and the one child Zeus claimed to despise. Ares is the raw physical horror of war: the noise, the panic, the rage. He rides a chariot with his sons Phobos (Fear) and Deimos (Terror) and takes no side but the bloodiest one.',
      powers: ['War, battle lust and slaughter', 'Courage and manliness', 'Inspiring panic', 'Invulnerability to common weapons (nearly)', 'Command of the battlefield'],
      symbols: ['Spear', 'Bronze helm', 'Dogs and vultures', 'Boar', 'Flaming torch and chariot'],
      family: { parents: 'Zeus and Hera', siblings: 'Hephaestus, Hebe, Eileithyia and others', consorts: 'Aphrodite', children: 'Phobos, Deimos, Harmonia, Eros (in some tellings), Adrestia' },
      myths: [
        { title: 'The Net of Hephaestus', summary: 'Helios told Hephaestus that Aphrodite was sleeping with Ares. The smith forged a net of gold wire and caught the lovers in the act, and called the gods to witness their shame.' },
        { title: 'The Bronze Jar', summary: 'The giant brothers Otus and Ephialtes captured the war god and locked him in a bronze jar for thirteen months. Hermes smuggled him out half-dead.' },
        { title: 'The Wound at Troy', summary: 'In the Iliad Athena guides Diomedes’s spear into Ares’s belly. The god bellows like ten thousand men and flees to Olympus to complain to Zeus, who tells him he is the most hateful of his children.' }
      ],
      facts: ['The Areopagus, the Athenian court on the Hill of Ares, was where Ares himself was tried for killing the son of Poseidon, said to be the first murder trial.', 'The Spartans reputedly kept a statue of him in chains so that victory would never leave the city.', 'Greeks honoured him less than Athena, and his cults were few.'],
      counterparts: [
        { culture: 'Roman', name: 'Mars', note: 'Father of Romulus and Remus, a far more dignified and central god than Ares.' },
        { culture: 'Norse', name: 'Týr', note: 'One-handed god of war and justice, who sacrificed his hand to bind Fenrir.' },
        { culture: 'Egyptian', name: 'Montu', note: 'Falcon-headed war god of Thebes, patron of the pharaoh in battle.' }
      ],
      episode: ep('Ares — The Bloodied God'),
      links: [
        { target: 'aphrodite', type: 'family', label: 'Lover caught in the golden net' },
        { target: 'athena', type: 'rival', label: 'Fury against strategy' },
        { target: 'hephaestus', type: 'rival', label: 'Brother and cuckolded smith' },
        { target: 'hera', type: 'family', label: 'Mother and his only defender' }
      ]
    },
    {
      id: 'hermes', name: 'Hermes', epithet: 'Messenger of the Gods · Guide of Souls',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('hermes'), portraitPos: 'center 20%', ribbonColor: '#d49a38',
      origins: 'Son of Zeus and the nymph Maia, born in a mountain cave on Cyllene. By noon on his first day he had invented the lyre; by evening he had stolen Apollo’s sacred cattle. Zeus made the clever infant his herald, a god of boundaries who passes freely between Olympus, earth and the realm of the dead.',
      powers: ['Messenger and herald', 'Guide of souls (psychopomp)', 'Thieves, trade and travelers', 'Invention and cunning speech', 'Swift flight'],
      symbols: ['Caduceus', 'Winged sandals', 'Traveler’s hat (petasos)', 'Tortoise', 'Rooster and ram'],
      family: { parents: 'Zeus and Maia', siblings: 'Half-brother of Apollo, Ares, Dionysus and the rest', consorts: 'Aphrodite (in some tales), many nymphs', children: 'Pan (in some versions), Hermaphroditus, Autolycus' },
      myths: [
        { title: 'The Theft of the Cattle', summary: 'The newborn drove fifty of Apollo’s cows backwards to hide their tracks, then slipped home to his cradle. When Apollo found him, Hermes played the lyre he had built from a tortoise shell. Apollo traded the cattle for the instrument.' },
        { title: 'The Slayer of Argus', summary: 'Zeus sent Hermes to free the cow Io from her hundred-eyed guard. He lulled Argus asleep with stories and music, then killed him.' },
        { title: 'The Ransom of Hector', summary: 'Hermes escorted the aged King Priam through the Greek camp at night to beg Achilles for his dead son’s body.' }
      ],
      facts: ['Boundary and road markers called herms, stone pillars with a head and phallus, stood at Athenian crossroads and doors.', 'In 415 BCE, the night before the Sicilian expedition, Athens woke to find the herms of the city mutilated, a scandal that helped destroy the general Alcibiades.', 'The word “hermeneutics” (interpretation) comes from his name.'],
      counterparts: [
        { culture: 'Roman', name: 'Mercury', note: 'God of merchants and messengers, with a major temple by the Circus Maximus.' },
        { culture: 'Egyptian', name: 'Thoth', note: 'Scribe of the gods and guide who records the weighing of hearts. Greeks fused them as Hermes Trismegistus.' },
        { culture: 'Norse', name: 'Odin', note: 'The wanderer in a broad hat, a god of words, tricks and the road between worlds.' }
      ],
      episode: ep('Hermes — The Trickster Messenger'),
      links: [
        { target: 'zeus', type: 'family', label: 'Father who made him herald' },
        { target: 'apollo', type: 'ally', label: 'Brother he robbed and then befriended' },
        { target: 'charon', type: 'ally', label: 'Delivers the dead to the river' },
        { target: 'persephone', type: 'ally', label: 'Escorted her back to the light' }
      ]
    },
    {
      id: 'aphrodite', name: 'Aphrodite', epithet: 'Foam-Born Goddess · Lady of Desire',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('aphrodite'), portraitPos: 'center 20%', ribbonColor: '#d45a7a',
      origins: 'Hesiod says she rose from the sea-foam where the severed genitals of Ouranos fell, and came ashore at Cyprus. Homer calls her the daughter of Zeus and Dione. Either way she is love as a force of nature, beautiful and ungovernable, a power that rules gods and mortals alike and wrecks cities.',
      powers: ['Love and desire', 'Beauty and charm', 'Fertility and the sea', 'Enchanting girdle (cestus)', 'Sway over gods and mortals'],
      symbols: ['Dove and sparrow', 'Scallop shell', 'Rose and myrtle', 'Golden girdle', 'Mirror'],
      family: { parents: 'Ouranos (by the foam), or Zeus and Dione', siblings: 'None in the foam tradition', consorts: 'Hephaestus (husband), Ares, Adonis, Anchises', children: 'Eros, Harmonia, Phobos, Deimos, Aeneas' },
      myths: [
        { title: 'The Judgment of Paris', summary: 'Eris threw a golden apple inscribed “to the fairest” among the goddesses. Paris chose Aphrodite, who bribed him with Helen, the most beautiful woman alive, and the Trojan War began.' },
        { title: 'Adonis', summary: 'She loved the mortal Adonis, and when a boar killed him, red anemones grew from his blood. Zeus ruled that he would spend part of the year with her and part with Persephone.' },
        { title: 'Pygmalion', summary: 'A sculptor fell in love with his own ivory statue. Aphrodite brought it to life at his prayer.' }
      ],
      facts: ['The name was explained as “foam-born” from aphros, a folk etymology the Greeks themselves adored.', 'At Sparta she was worshipped armed, as Aphrodite Areia.', 'Her cult at Paphos in Cyprus, with an aniconic conical stone, lasted into the Roman era.'],
      counterparts: [
        { culture: 'Roman', name: 'Venus', note: 'Ancestor of the Julian family through her son Aeneas.' },
        { culture: 'Mesopotamian', name: 'Inanna (Ishtar)', note: 'Queen of Heaven. Love and war are both hers, and the likely root of Aphrodite’s cult.' },
        { culture: 'Norse', name: 'Freyja', note: 'Goddess of love, beauty and magic who also claims half the battle dead.' }
      ],
      episode: ep('Aphrodite — The Foam-Born'),
      links: [
        { target: 'ares', type: 'family', label: 'Lover and father of her children' },
        { target: 'hephaestus', type: 'family', label: 'Husband she deceived' },
        { target: 'artemis', type: 'rival', label: 'Opposing powers over Hippolytus' },
        { target: 'cronus', type: 'family', label: 'Born of the wound he dealt' }
      ]
    },
    {
      id: 'hephaestus', name: 'Hephaestus', epithet: 'The Lame Smith · Master of the Divine Forge',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('hephaestus'), portraitPos: 'center 20%', ribbonColor: '#e0742a',
      origins: 'Son of Hera, either with Zeus or conceived by her alone. He was lame from birth or thrown from Olympus for his deformity or for siding with his mother, and he fell for a day onto the island of Lemnos. He built a forge there and became the only god who works: the smith who made every wonder of heaven.',
      powers: ['Metalworking and the forge', 'Fire and volcanoes', 'Divine craftsmanship', 'Automata and mechanical servants', 'Invention of weapons and armour'],
      symbols: ['Anvil and hammer', 'Tongs', 'Forge flame', 'Volcano', 'Donkey'],
      family: { parents: 'Hera (and Zeus, in most accounts)', siblings: 'Ares, Hebe, Eileithyia', consorts: 'Aphrodite, or Aglaea (a Grace) in Hesiod', children: 'Erichthonius (by Gaia), Periphetes, the Cabeiri (in some traditions)' },
      myths: [
        { title: 'The Golden Throne', summary: 'He sent his mother Hera a golden throne that trapped her fast. None of the gods could free her. Dionysus got him drunk and carried him back to Olympus on a mule until he relented.' },
        { title: 'The Shield of Achilles', summary: 'At Thetis’s plea, Hephaestus forged new armour for Achilles in a single night, including a shield that held the whole world: earth, sea, sky, two cities, a harvest and a dance.' },
        { title: 'The Making of Pandora', summary: 'On Zeus’s orders he moulded the first woman from clay and earth. The gods all gave her gifts, and she carried the jar of every sorrow.' }
      ],
      facts: ['In the Iliad he is attended by golden maidens that think, speak and move, among the first robots of western literature.', 'The Hephaisteion in Athens is the best preserved of all ancient Greek temples.', 'In some accounts he, not Prometheus, split Zeus’s head open to release Athena.'],
      counterparts: [
        { culture: 'Roman', name: 'Vulcan', note: 'God of fire and the forge, with a festival in August to ward off fire.' },
        { culture: 'Egyptian', name: 'Ptah', note: 'Craftsman-god of Memphis who shaped the world by thought and speech.' },
        { culture: 'Norse', name: 'Völundr (Wayland)', note: 'Lame, captive master smith who forges his revenge.' }
      ],
      episode: ep('Hephaestus — The Forge-God'),
      links: [
        { target: 'hera', type: 'family', label: 'Mother who threw him down' },
        { target: 'aphrodite', type: 'family', label: 'Wife who betrayed him' },
        { target: 'ares', type: 'rival', label: 'Rival in the golden net' },
        { target: 'athena', type: 'ally', label: 'Fellow patron of craft' },
        { target: 'prometheus', type: 'rival', label: 'Chained him under orders' }
      ]
    },
    {
      id: 'demeter', name: 'Demeter', epithet: 'Mother of the Harvest · Giver of Grain',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('demeter'), portraitPos: 'center 20%', ribbonColor: '#c9a03a',
      origins: 'Daughter of Cronus and Rhea, a Titan-born sister of Zeus. She is the goddess of grain and bread, the source of the cycle of sowing and harvest, and the force behind the Eleusinian Mysteries, the most sacred secret rites of the Greek world. Her gifts are life, and her sorrow can starve the world.',
      powers: ['Grain and agriculture', 'The seasons', 'Fertility of the earth', 'Sacred law and the Mysteries', 'Famine as a weapon'],
      symbols: ['Sheaf of wheat', 'Torch', 'Poppy', 'Cornucopia', 'Pig and serpent'],
      family: { parents: 'Cronus and Rhea', siblings: 'Hestia, Hera, Hades, Poseidon, Zeus', consorts: 'Zeus; Iasion (a mortal lover)', children: 'Persephone, Plutus, Arion (with Poseidon)' },
      myths: [
        { title: 'The Search for Persephone', summary: 'When Hades took her daughter, Demeter wandered the earth with torches for nine days. In disguise she nursed a king’s infant at Eleusis. Then she withheld the harvest until the gods bargained for her return.' },
        { title: 'Triptolemus', summary: 'In thanks to the royal house of Eleusis, she taught the young prince Triptolemus to farm and sent him across the world in a chariot drawn by serpents to spread grain.' },
        { title: 'Erysichthon', summary: 'A king who cut down her sacred grove was cursed with endless hunger. He ate everything in his kingdom, sold his daughter for food, and finally devoured himself.' }
      ],
      facts: ['The secrets of the Eleusinian Mysteries, performed for roughly two thousand years, were kept so well that we still do not know exactly what happened inside the hall.', 'Initiates drank kykeon, a barley and mint drink, and fasted before it, as Demeter did in her grief.', 'In Arcadia, a Black Demeter was worshipped with a horse’s head.'],
      counterparts: [
        { culture: 'Roman', name: 'Ceres', note: 'Goddess of grain whose name gives us “cereal”.' },
        { culture: 'Egyptian', name: 'Isis', note: 'Grieving mother-goddess who restores the dead and gives grain. Greeks linked them.' },
        { culture: 'Norse', name: 'Sif', note: 'Golden-haired wife of Thor, often read as a symbol of ripe wheat.' }
      ],
      episode: ep('Demeter — The Mother’s Winter'),
      links: [
        { target: 'hecate', type: 'ally', label: 'Carried the torches in her search' },
        { target: 'persephone', type: 'family', label: 'Daughter taken from her' },
        { target: 'hades', type: 'rival', label: 'Took her child, starved the earth' },
        { target: 'zeus', type: 'family', label: 'Brother and father of Persephone' },
        { target: 'cronus', type: 'family', label: 'Swallowed child of the Titan' }
      ]
    },
    {
      id: 'dionysus', name: 'Dionysus', epithet: 'The Twice-Born · God of Wine and Ecstasy',
      realm: 'greek', category: 'olympian', inTrials: false,
      portrait: P('dionysus'), portraitPos: 'center 20%', ribbonColor: '#8c3a6e',
      origins: 'Son of Zeus and the mortal Semele, and the youngest Olympian. Hera destroyed his mother, and Zeus saved him by sewing him into his own thigh until birth. He is the god of the vine and the mask, the loosener who frees minds, communities and sometimes the madness that waits underneath.',
      powers: ['Wine and revelry', 'Theatre and masks', 'Ecstasy and madness', 'Rebirth and fertility', 'Transformation'],
      symbols: ['Grapevine and ivy', 'Thyrsus', 'Panther and leopard', 'Bull and goat', 'Theatre mask'],
      family: { parents: 'Zeus and Semele', siblings: 'Half-brother of Apollo, Hermes, Athena and the rest', consorts: 'Ariadne', children: 'Oenopion, Staphylus, Thoas, Priapus (in some tellings)' },
      myths: [
        { title: 'The Maenads and King Pentheus', summary: 'When Pentheus of Thebes refused to honour the new god, Dionysus drove the city’s women into a frenzy. Pentheus spied on the revels dressed as a woman, and his own mother tore him apart believing him a lion.' },
        { title: 'The Pirates', summary: 'Pirates seized him thinking he was a rich prince. Vines grew over the ship, the mast became a snake and lions appeared. Terrified, the crew leapt into the sea and turned to dolphins.' },
        { title: 'Ariadne on Naxos', summary: 'Abandoned by Theseus on a beach, Ariadne was found by Dionysus. He married her and set her wedding crown among the stars.' }
      ],
      facts: ['Greek tragedy itself began as part of his festival, the City Dionysia, held every spring in the theatre at the foot of the Acropolis.', 'His name appears on Mycenaean Linear B tablets, proving he was worshipped in Greece centuries before Homer.', 'Heraclitus reportedly claimed that Hades and Dionysus are one and the same.'],
      counterparts: [
        { culture: 'Roman', name: 'Bacchus (Liber)', note: 'Wine and release. The Senate famously cracked down on his Bacchanalia in 186 BCE.' },
        { culture: 'Egyptian', name: 'Osiris', note: 'Vine and grain, death and rebirth. Herodotus identified the two.' },
        { culture: 'Mesopotamian', name: 'Dumuzi (Tammuz)', note: 'The dying and returning vegetation god mourned each year.' }
      ],
      episode: ep('Dionysus — The Twice-Born'),
      links: [
        { target: 'zeus', type: 'family', label: 'Father who bore him in his thigh' },
        { target: 'hera', type: 'rival', label: 'Persecuted by the queen' },
        { target: 'apollo', type: 'ally', label: 'Twin faces of Delphi: order and ecstasy' },
        { target: 'hades', type: 'counterpart', label: 'Heraclitus: “Hades and Dionysus are one”' }
      ]
    },
    {
      id: 'persephone', name: 'Persephone', epithet: 'Queen of the Underworld · Maiden of Spring',
      realm: 'greek', category: 'underworld', inTrials: false,
      portrait: P('persephone'), portraitPos: 'center 20%', ribbonColor: '#9a4ba8',
      origins: 'Daughter of Zeus and Demeter, known first as Kore, “the Maiden”. She is the spring-goddess who gathers flowers in sunlit meadows and the awful queen who rules beside Hades. In her single story the Greeks explained the seasons, grief, death and the cost of a bargain.',
      powers: ['Spring growth and the return of the seasons', 'Rule over the dead beside Hades', 'Passage between worlds', 'Mercy and judgment of shades', 'Command of the underworld’s bounty'],
      symbols: ['Pomegranate', 'Narcissus', 'Sheaf of wheat', 'Torch', 'Bat'],
      family: { parents: 'Zeus and Demeter', siblings: 'Half-sister of Athena, Apollo, Artemis and the rest', consorts: 'Hades', children: 'Zagreus (in Orphic texts), Melinoe (in Orphic hymns)' },
      myths: [
        { title: 'The Pomegranate', summary: 'Hades took her to the underworld. After Hermes arrived with Zeus’s order for her return, he tricked her into eating pomegranate seeds. Because she had eaten of the dead, she must spend part of every year below.' },
        { title: 'The Contested Adonis', summary: 'Aphrodite hid the infant Adonis in a chest and left it with Persephone. When Persephone opened it she refused to give him back, and Zeus split his year between them.' },
        { title: 'Psyche’s Errand', summary: 'Aphrodite sent the mortal Psyche to fetch a box of beauty from Persephone’s palace. The queen filled it, and curious Psyche opened it, only to fall into a deathlike sleep.' }
      ],
      facts: ['In the Odyssey, Persephone is “dread Persephoneia”, a grim queen who sends a gorgon’s head against the living.', 'Terracotta plaques from Locri in southern Italy show her in the underworld, enthroned beside Hades with a cockerel and a flower.', 'At Eleusis she was worshipped as the daughter returning with her mother.'],
      counterparts: [
        { culture: 'Roman', name: 'Proserpina', note: 'Underworld queen and daughter of Ceres, the same abduction story.' },
        { culture: 'Japanese', name: 'Izanami', note: 'First goddess of the underworld. Having eaten the food of Yomi, she can no longer return.' },
        { culture: 'Mesopotamian', name: 'Ereshkigal', note: 'Queen of the land of no return. Her sister Inanna’s descent parallels Persephone’s.' }
      ],
      episode: ep('Persephone — The Pomegranate Queen'),
      links: [
        { target: 'hecate', type: 'ally', label: 'Torchbearer of her return to the light' },
        { target: 'hades', type: 'family', label: 'Husband and king of the dead' },
        { target: 'demeter', type: 'family', label: 'Mother whose grief starves the earth' },
        { target: 'hermes', type: 'ally', label: 'Escort of her yearly return' },
        { target: 'cerberus', type: 'ally', label: 'Hound who fawns on the queen' }
      ]
    },
    {
      id: 'cronus', frame: { box: [0.28, 0.04, 0.98, 0.5] }, name: 'Cronus', epithet: 'King of the Titans · Devourer of His Children',
      realm: 'greek', category: 'titan', inTrials: false,
      portrait: P('cronus'), portraitPos: 'center 20%', ribbonColor: '#a8742a',
      origins: 'Youngest of the first Titans, son of Ouranos (Sky) and Gaia (Earth). Gaia handed him a sickle of adamant, and he used it to castrate his tyrant father and take the sky. He ruled during the Golden Age. But he had been warned that his own child would unseat him, and he did what tyrants do.',
      powers: ['Rule of the Titans and the Golden Age', 'Harvest and the sickle', 'Time (in later tradition)', 'Prophetic foreknowledge of doom', 'Dominion over the sky before Zeus'],
      symbols: ['Sickle or scythe', 'Swaddled stone', 'Harvest sheaf', 'Hourglass (later tradition)', 'Crow'],
      family: { parents: 'Ouranos and Gaia', siblings: 'Oceanus, Hyperion, Iapetus, Rhea, Themis and the other Titans', consorts: 'Rhea', children: 'Hestia, Demeter, Hera, Hades, Poseidon, Zeus' },
      myths: [
        { title: 'The Sickle', summary: 'Ouranos buried his monstrous children inside Gaia. She forged a sickle and Cronus ambushed his father at night, cutting him down and flinging the severed part into the sea. From the foam rose Aphrodite.' },
        { title: 'The Swallowed Children', summary: 'Cronus swallowed each child as Rhea bore it. For Zeus she swaddled a stone, and the Titan king gulped it down without noticing.' },
        { title: 'The Fall of the Titans', summary: 'Zeus, grown, forced Cronus to vomit the five siblings back up. The war that followed, the Titanomachy, ended with the Titans bound in Tartarus.' }
      ],
      facts: ['His festival, the Kronia, briefly reversed social order: slaves and masters feasted together in memory of the Golden Age.', 'Over time Cronus was confused with Chronos, “Time”, and so Father Time carries a scythe to this day.', 'Pindar offers a late twist: Zeus eventually freed Cronus to rule the Isles of the Blessed.'],
      counterparts: [
        { culture: 'Roman', name: 'Saturn', note: 'Reigned over a Golden Age in Latium. His Saturnalia in December is the root of many midwinter customs.' },
        { culture: 'Norse', name: 'Ymir', note: 'Primeval giant killed by his own descendants, Odin and his brothers, who then built the world from his body.' },
        { culture: 'Mesopotamian', name: 'Apsu', note: 'Primordial father slain by his descendants when they could no longer stand his noise.' }
      ],
      episode: ep('Cronus — The Titan King'),
      links: [
        { target: 'zeus', type: 'rival', label: 'Fated to be overthrown by him' },
        { target: 'poseidon', type: 'family', label: 'Swallowed and later freed' },
        { target: 'hades', type: 'family', label: 'First child swallowed' },
        { target: 'demeter', type: 'family', label: 'Daughter taken into his belly' },
        { target: 'prometheus', type: 'family', label: 'Nephew from the Titan line' }
      ]
    },
    {
      id: 'prometheus', name: 'Prometheus', epithet: 'The Forethinker · Thief of Fire',
      realm: 'greek', category: 'titan', inTrials: false,
      portrait: P('prometheus'), portraitPos: 'center 20%', ribbonColor: '#e0702a',
      origins: 'A Titan, son of Iapetus and brother to Atlas and Epimetheus, whose name means “Forethought”. He sided with Zeus in the Titan war, but he sided with humanity afterwards. Many later tellings credit him with shaping the first people from clay, and with the fire that makes them more than animals.',
      powers: ['Foresight and cunning', 'Fire and craft', 'Creation of humankind (later tradition)', 'Prophecy', 'Defiance'],
      symbols: ['Fire in a fennel stalk', 'Eagle', 'Chains', 'Clay', 'Torch'],
      family: { parents: 'Iapetus and Clymene (or Themis)', siblings: 'Atlas, Epimetheus, Menoetius', consorts: 'Pronoia, or Hesione in some versions', children: 'Deucalion (the flood survivor)' },
      myths: [
        { title: 'The Trick at Mecone', summary: 'He split a sacrificial ox into two piles, hiding good meat inside the stomach and tucking bones beneath glistening fat. Zeus picked the fat, and humans kept the meat from then on.' },
        { title: 'The Theft of Fire', summary: 'In punishment Zeus withheld fire from mortals. Prometheus carried it down to earth hidden in the hollow of a giant fennel stalk, and humanity had flame, craft and civilisation.' },
        { title: 'The Eagle and the Liver', summary: 'Zeus chained him to a crag in the Caucasus where an eagle ate his liver, which grew back each night. Heracles eventually shot the eagle and broke the chains.' }
      ],
      facts: ['Aeschylus’s tragedy Prometheus Bound shows him not as a victim but as defiant: he knows a secret that could end Zeus’s reign.', 'A torch-race, the Prometheia, was run in his honour on the road to the Academy at Athens.', 'The regrowing liver may reflect ancient observation that the organ truly regenerates, though no one knew it.'],
      counterparts: [
        { culture: 'Mesopotamian', name: 'Enki (Ea)', note: 'The clever god of wisdom who defies his fellow gods to save humankind from the flood.' },
        { culture: 'Norse', name: 'Loki', note: 'Fire-linked trickster, bound beneath a serpent’s dripping venom.' },
        { culture: 'Egyptian', name: 'Khnum', note: 'The potter-god who moulds mankind on his wheel.' }
      ],
      episode: ep('Prometheus — The Thief of Fire'),
      links: [
        { target: 'zeus', type: 'rival', label: 'Defied the king and paid for it' },
        { target: 'cronus', type: 'family', label: 'Of the Titan blood he betrayed' },
        { target: 'hephaestus', type: 'rival', label: 'Forged the chains for Zeus' },
        { target: 'athena', type: 'ally', label: 'Taught him the arts he gave mankind' }
      ]
    },
    {
      id: 'perseus', name: 'Perseus', epithet: 'Slayer of the Gorgon · Hero of Argos',
      realm: 'greek', category: 'hero', inTrials: false,
      portrait: P('perseus'), portraitPos: 'center 20%', ribbonColor: '#4fa0b8',
      origins: 'Son of Zeus and the princess Danaë, who was locked away in a bronze chamber because an oracle said her son would kill her father, King Acrisius. Zeus came to her as a shower of gold. Sealed into a chest and cast into the sea, mother and infant washed up on Seriphos, where Perseus grew into the first great hero of Greek legend.',
      powers: ['Gorgon-slaying', 'Flight (Hermes’s sandals)', 'Invisibility (Cap of Hades)', 'Divine arms and favour', 'Founder of Mycenae'],
      symbols: ['Harpe (adamantine sickle)', 'Winged sandals', 'Cap of Hades', 'Polished shield', 'Medusa’s head in the kibisis'],
      family: { parents: 'Zeus and Danaë', siblings: 'Half-brother of Heracles, Athena, Apollo and the others', consorts: 'Andromeda', children: 'Perses, Alcaeus, Sthenelus, Electryon, Gorgophone' },
      myths: [
        { title: 'The Gifts of the Gods', summary: 'The nymphs lent Perseus a bag and the Cap of Hades. Hermes gave him winged sandals and an adamantine sickle, and Athena a polished bronze shield. He tricked the Graeae, three old women sharing one eye, into revealing the road to the Gorgons.' },
        { title: 'Andromeda', summary: 'Flying home, he saw Andromeda chained to a rock as a sacrifice to the sea monster Cetus. He killed the beast, freed her and married her, though her jilted betrothed ambushed the wedding. Perseus drew out Medusa’s head and turned the whole party to stone.' },
        { title: 'The Fulfilled Prophecy', summary: 'At a games in Larissa, Perseus’s thrown discus struck an older spectator and killed him. It was Acrisius, his grandfather, and the oracle was fulfilled after all.' }
      ],
      facts: ['The constellation Perseus sits in the sky near Andromeda, Cassiopeia, Cepheus and Cetus, the whole cast of the myth.', 'The star Algol, “the Demon”, marks the Gorgon’s eye. Its regular dimming is truly a pair of eclipsing stars.', 'Herodotus says the Persians took their name from Perses, Perseus’s son.'],
      counterparts: [
        { culture: 'Japanese', name: 'Susanoo', note: 'Storm-god who slays the eight-headed serpent Yamata no Orochi to rescue a princess, a story eerily close to Perseus and Andromeda.' },
        { culture: 'Norse', name: 'Sigurd', note: 'Dragon-slayer who wins a hoard and a fatal fame.' },
        { culture: 'Mesopotamian', name: 'Gilgamesh', note: 'Hero who kills the monstrous guardian Humbaba of the cedar forest.' }
      ],
      episode: ep('Perseus — The Gorgon Slayer'),
      links: [
        { target: 'medusa', type: 'rival', label: 'Slew the Gorgon by reflection' },
        { target: 'athena', type: 'ally', label: 'Gave him the mirror-shield' },
        { target: 'hermes', type: 'ally', label: 'Lent him sandals and sickle' },
        { target: 'zeus', type: 'family', label: 'Father, in a shower of gold' }
      ]
    }
  ];

  window.ISM_GRIMOIRE_DATA = {
    realms: [
      { id: 'greek', name: 'Greek', subtitle: 'Olympus & the Underworld', unlocked: true, accent: '#f0cf8a' },
      { id: 'norse', name: 'Norse', subtitle: 'The Nine Realms — Being forged', unlocked: false, accent: '#5fe0a8' },
      { id: 'egyptian', name: 'Egyptian', subtitle: 'The Duat — Being forged', unlocked: false, accent: '#f2a94a' },
      { id: 'japanese', name: 'Japanese', subtitle: 'Takamagahara — Being forged', unlocked: false, accent: '#ff5a4a' },
      { id: 'beyond', name: 'Beyond', subtitle: 'Folklore & Beasts — Being forged', unlocked: false, accent: '#9fb4c7' }
    ],
    chapters: {
      greek: {
        id: 'greek',
        title: 'Greek Chapter',
        subtitle: 'Gods and creatures of Olympus & the Underworld',
        entries: entries
      },
      // Hidden, sealed chapter: Beyond stays locked (realms[].unlocked: false). The Wendigo waits here; it is no longer part of the Greek journey.
      beyond: {
        id: 'beyond',
        title: 'Beyond',
        subtitle: 'Folklore & beasts from outside the great pantheons',
        entries: [
    {
        id: 'wendigo', name: 'Wendigo', epithet: 'The Hunger Between the Worlds · Spirit of the Frozen North',
        realm: 'beyond', category: 'monster', inTrials: false, noThreads: true, cultureLabel: 'Algonquian folklore',
        portrait: S('wendigo'), portraitPos: 'center 30%', ribbonColor: '#7ea6d6',
        origins: 'The Wendigo is not a Greek figure. It belongs to the oral traditions of Algonquian-speaking peoples of the northern woodlands, among them the Ojibwe and the Cree, who tell of a gaunt, towering being bound to winter, famine and an appetite that nothing can fill. Iron Saga Myths once sketched it as a keeper of a frozen threshold; this page records the tradition it comes from.',
        powers: ['Insatiable hunger', 'Winter, famine and killing cold', 'Stalking unseen through snow and wind', 'Preying on greed and fear'],
        symbols: ['Ice and deep snow', 'The winter wind', 'A gaunt, towering figure', 'Antlers and bone (in this saga’s art)'],
        family: { parents: 'None recorded', siblings: 'None recorded', consorts: 'None recorded', children: 'None recorded' },
        myths: [
          { title: 'The Hunger That Cannot End', summary: 'In many tellings the Wendigo is never full: the more it devours, the hungrier it grows. The tales use it to give a face to famine and to the greed that takes more than its share.' },
          { title: 'A Warning Told in Winter', summary: 'Stories of the Wendigo were told in the cold months as cautionary tales, warning of the horror of cannibalism in times of starvation and of the danger of turning inward and away from the community.' },
          { title: 'Melting the Heart', summary: 'In some Ojibwe tellings the Wendigo has a heart of ice, and a hero can only destroy it by melting that heart with fire.' }
        ],
        facts: ['The name varies with the language: windigo, wiindigoo and witiko are all spellings of the same tradition.', 'Its stories are living cultural heritage. Many Algonquian peoples treat the Wendigo with seriousness and care, not as a simple monster.', 'Depictions differ widely, from a skeletal giant to a spirit of the wind, so no single image is the “true” Wendigo.'],
        counterparts: [
          { culture: 'Greek', name: 'Erysichthon', note: 'Cursed by Demeter with a hunger no feast could end, he devoured his own wealth and, in Ovid’s telling, in the end himself.' },
          { culture: 'Greek', name: 'Lycaon', note: 'The king of Arcadia who served human flesh to Zeus and was turned into a wolf.' },
          { culture: 'Japanese', name: 'Gaki', note: 'The “hungry ghosts” of Buddhist belief, tormented by a craving that can never be satisfied.' }
        ],
        episode: ep('The Frozen Threshold'),
        links: []
      }
        ]
      }
    }
  };
})();
