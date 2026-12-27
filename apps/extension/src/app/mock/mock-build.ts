import type { BuildDto } from '@poe2-twitch/shared';

/**
 * Mock build generated from a real Path of Building 2 export.
 * Values mirror the EBS parser output (M4) so UI development does not depend on the backend.
 */
export const MOCK_BUILD: BuildDto = {
  "meta": {
    "className": "Witch",
    "ascendancy": "Blood Mage",
    "level": 96,
    "mainSkillGroup": 8,
    "mainSkillName": "Bonestorm",
    "treeVersion": "1_0",
    "characterName": "DemoBloodMage",
    "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp"
  },
  "stats": [
    {
      "key": "CombinedDPS",
      "value": 94588.161366667
    },
    {
      "key": "TotalDPS",
      "value": 94588.161366667
    },
    {
      "key": "AverageHit",
      "value": 28376.44841
    },
    {
      "key": "Speed",
      "value": 17.44
    },
    {
      "key": "HitSpeed",
      "value": 3.3333333333333
    },
    {
      "key": "CritChance",
      "value": 46.35
    },
    {
      "key": "CritMultiplier",
      "value": 5.36
    },
    {
      "key": "HitChance",
      "value": 100
    },
    {
      "key": "Life",
      "value": 3112
    },
    {
      "key": "EnergyShield",
      "value": 4458
    },
    {
      "key": "Mana",
      "value": 769
    },
    {
      "key": "Spirit",
      "value": 158
    },
    {
      "key": "SpiritUnreserved",
      "value": 2
    },
    {
      "key": "Armour",
      "value": 307
    },
    {
      "key": "Evasion",
      "value": 9
    },
    {
      "key": "Ward",
      "value": 0
    },
    {
      "key": "TotalEHP",
      "value": 18811.704994987
    },
    {
      "key": "PhysicalMaximumHitTaken",
      "value": 9076
    },
    {
      "key": "FireMaximumHitTaken",
      "value": 32310
    },
    {
      "key": "ColdMaximumHitTaken",
      "value": 32310
    },
    {
      "key": "LightningMaximumHitTaken",
      "value": 32310
    },
    {
      "key": "ChaosMaximumHitTaken",
      "value": 17940
    },
    {
      "key": "FireResist",
      "value": 75
    },
    {
      "key": "ColdResist",
      "value": 75
    },
    {
      "key": "LightningResist",
      "value": 75
    },
    {
      "key": "ChaosResist",
      "value": 62
    },
    {
      "key": "FireResistOverCap",
      "value": 11
    },
    {
      "key": "ColdResistOverCap",
      "value": 12
    },
    {
      "key": "LightningResistOverCap",
      "value": 10
    },
    {
      "key": "ChaosResistOverCap",
      "value": 0
    },
    {
      "key": "EffectiveBlockChance",
      "value": 0
    },
    {
      "key": "EffectiveSpellSuppressionChance",
      "value": 0
    },
    {
      "key": "EffectiveMovementSpeedMod",
      "value": 1.552
    },
    {
      "key": "LifeRegenRecovery",
      "value": 216.1
    },
    {
      "key": "ManaRegenRecovery",
      "value": 33.8
    },
    {
      "key": "Str",
      "value": 77
    },
    {
      "key": "Dex",
      "value": 52
    },
    {
      "key": "Int",
      "value": 159
    },
    {
      "key": "PowerChargesMax",
      "value": 3
    },
    {
      "key": "FrenzyChargesMax",
      "value": 3
    },
    {
      "key": "EnduranceChargesMax",
      "value": 3
    }
  ],
  "items": [
    {
      "slot": "Weapon 1",
      "rarity": "UNIQUE",
      "name": "Screamcatcher",
      "baseType": "Roaring Staff",
      "itemLevel": 53,
      "quality": 20,
      "levelReq": 50,
      "corrupted": true,
      "twiceCorrupted": true,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [
        {
          "text": "60% increased Spell Damage",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "+1 to Level of all Spell Skills",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: Archon recovery period expires 30% faster",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 15% increased Immobilisation Buildup",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "21% increased chance to Shock",
          "kind": null,
          "flags": [
            "enchant"
          ]
        },
        {
          "text": "Grants Skill: Level 20 Unleash",
          "kind": null,
          "flags": []
        },
        {
          "text": "Grants Skill: Level 20 Eternal Screams",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "112% more Spell Damage",
          "kind": null,
          "flags": []
        },
        {
          "text": "+36 to Intelligence",
          "kind": null,
          "flags": []
        },
        {
          "text": "+3 to Level of all Physical Spell Skills",
          "kind": null,
          "flags": []
        },
        {
          "text": "Debuffs you inflict have 25% increased Slow Magnitude",
          "kind": null,
          "flags": []
        },
        {
          "text": "Deal no Elemental Damage",
          "kind": null,
          "flags": []
        },
        {
          "text": "Enemies Pinned by you are Pacified",
          "kind": null,
          "flags": []
        },
        {
          "text": "41% increased Pin Buildup",
          "kind": null,
          "flags": []
        },
        {
          "text": "Trigger Eternal Screams when you Pin a target",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [
        "Hedgewitch Assandra's Rune of Wisdom",
        "Perfect Iron Rune"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [
        "Level 20 Unleash",
        "Level 20 Eternal Screams"
      ],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/Staves/Uniques/Screamcatcher.webp",
      "rawText": "Rarity: UNIQUE\nScreamcatcher\nRoaring Staff\nUnique ID: 6dd5387003ccb93415eb1ae44bfd65043ea7634c964ec3fbcbf832d99eb748a8\nItem Level: 53\nQuality: 20\nSockets: S S\nRune: Hedgewitch Assandra's Rune of Wisdom\nRune: Perfect Iron Rune\nLevelReq: 50\nImplicits: 7\n{enchant}{rune}60% increased Spell Damage\n{enchant}{rune}+1 to Level of all Spell Skills\n{enchant}{rune}Bonded: Archon recovery period expires 30% faster\n{enchant}{rune}Bonded: 15% increased Immobilisation Buildup\n{tags:elemental,lightning,ailment}{enchant}{range:0.1}(20-30)% increased chance to Shock\nGrants Skill: Level 20 Unleash\nGrants Skill: Level 20 Eternal Screams\n112% more Spell Damage\n{tags:attribute}+36 to Intelligence\n{tags:physical,caster,gem}+3 to Level of all Physical Spell Skills\n{range:0.5}Debuffs you inflict have (20-30)% increased Slow Magnitude\n{tags:elemental_damage,damage,elemental}Deal no Elemental Damage\n{tags:physical}Enemies Pinned by you are Pacified\n41% increased Pin Buildup\n{tags:skill}Trigger Eternal Screams when you Pin a target\nTwice Corrupted"
    },
    {
      "slot": "Weapon 1 Swap",
      "rarity": "MAGIC",
      "name": "Emperor's Lumbering Talisman of the Virtuoso",
      "baseType": "Lumbering Talisman",
      "itemLevel": 80,
      "quality": 0,
      "levelReq": 52,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Bonded: Adds 6 to 10 Physical Damage to Attacks",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: Adds 5 to 8 Cold damage to Attacks",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "+12 to Intelligence",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "70% increased Physical Damage",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+166 to Accuracy Rating",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+31 to Intelligence",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [
        "Greater Resolve Rune"
      ],
      "sockets": [
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Offhand/Talismans/LumberingTalisman.webp",
      "rawText": "Rarity: MAGIC\nEmperor's Lumbering Talisman of the Virtuoso\nUnique ID: 6872140c9e13c8bf0f9a6fd2f2f07380248ad1331b475848413e7a0fd98bc6dd\nCrafted: true\nPrefix: {range:0.555556,0.666667}LocalIncreasedPhysicalDamagePercentAndAccuracyRating7\nSuffix: {range:0}Intelligence8\nItem Level: 80\nQuality: 0\nSockets: S\nRune: Greater Resolve Rune\nLevelReq: 52\nImplicits: 3\n{enchant}{rune}Bonded: Adds 6 to 10 Physical Damage to Attacks\n{enchant}{rune}Bonded: Adds 5 to 8 Cold damage to Attacks\n{enchant}{rune}+12 to Intelligence\n{tags:physical_damage,damage,physical,attack}{prefix}{range:0.555556}(65-74)% increased Physical Damage\n{tags:physical_damage,damage,physical,attack}{prefix}{range:0.666667}+(150-174) to Accuracy Rating\n{tags:attribute}{suffix}{range:0}+(31-33) to Intelligence"
    },
    {
      "slot": "Helmet",
      "rarity": "RARE",
      "name": "Foe Veil",
      "baseType": "Vermeil Circlet",
      "itemLevel": 66,
      "quality": 20,
      "levelReq": 45,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "328"
        }
      ],
      "implicits": [
        {
          "text": "+13% to Chaos Resistance",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "25% increased Pin Duration",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "95% increased Energy Shield",
          "kind": "prefix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "+72 to maximum Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+143 to maximum Life",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "33% increased Critical Hit Chance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+30% to Fire Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+35% to Lightning Resistance",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [
        "Soul Core of Opiloti",
        "Soul Core of Tacati"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Helmets/Basetypes/HelmetInt07.webp",
      "rawText": "Rarity: RARE\nFoe Veil\nVermeil Circlet\nEnergy Shield: 328\nUnique ID: f7ca4c1edf3ee726fd54ac95834207477cef028012329c7db629619705dae914\nCrafted: true\nPrefix: {range:0.158}IncreasedLife9\nPrefix: {range:0.917}LocalIncreasedEnergyShield8\nPrefix: {fractured}{range:0.375}LocalIncreasedEnergyShieldPercent7_\nSuffix: {range:0.75}CriticalStrikeChance5\nSuffix: {range:1}FireResist5\nSuffix: {range:1}LightningResist6\nItem Level: 66\nQuality: 20\nSockets: S S\nRune: Soul Core of Opiloti\nRune: Soul Core of Tacati\nLevelReq: 45\nImplicits: 2\n{enchant}{rune}+13% to Chaos Resistance\n{enchant}{rune}25% increased Pin Duration\n{tags:defences,energy_shield}{prefix}{fractured}{range:0.375}(92-100)% increased Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.916667}+(61-73) to maximum Energy Shield\n{tags:resource,life}{prefix}{range:0.157895}+(140-159) to maximum Life\n{tags:critical}{suffix}{range:0.75}(30-34)% increased Critical Hit Chance\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{suffix}{range:1}+(26-30)% to Fire Resistance\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{suffix}{range:1}+(31-35)% to Lightning Resistance\nCorrupted"
    },
    {
      "slot": "Body Armour",
      "rarity": "RARE",
      "name": "Bramble Suit",
      "baseType": "Vile Robe",
      "itemLevel": 82,
      "quality": 25,
      "levelReq": 65,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "841"
        }
      ],
      "implicits": [
        {
          "text": "60% increased Armour, Evasion and Energy Shield",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: +60 to maximum Life",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: +60 to maximum Mana",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "+37% to Lightning Resistance",
          "kind": "suffix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "+83 to maximum Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "105% increased Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+43 to Spirit",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+33 to Intelligence",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+40% to Cold Resistance",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [
        "Perfect Iron Rune",
        "Perfect Iron Rune",
        "Perfect Iron Rune"
      ],
      "sockets": [
        "S",
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/BodyArmours/Basetypes/BodyInt03.webp",
      "rawText": "Rarity: RARE\nBramble Suit\nVile Robe\nEnergy Shield: 841\nUnique ID: e0d7fb9df6e479b2877b1b33fac78071348a7c215feb43c877b07f1c5bdb0bb8\nCrafted: true\nPrefix: {desecrated}{range:0}IncreasedSpirit4\nPrefix: {range:0.444}LocalIncreasedEnergyShieldPercent8\nPrefix: {range:0.222}LocalIncreasedEnergyShield10\nSuffix: {range:1}Intelligence8\nSuffix: {range:1}ColdResist7\nSuffix: {fractured}{range:0.25}LightningResist7\nItem Level: 82\nQuality: 25\nSockets: S S S\nRune: Perfect Iron Rune\nRune: Perfect Iron Rune\nRune: Perfect Iron Rune\nLevelReq: 65\nImplicits: 3\n{enchant}{rune}60% increased Armour, Evasion and Energy Shield\n{enchant}{rune}Bonded: +60 to maximum Life\n{enchant}{rune}Bonded: +60 to maximum Mana\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{suffix}{fractured}{range:0.25}+(36-40)% to Lightning Resistance\n{tags:defences,energy_shield}{prefix}{range:0.222222}+(81-90) to maximum Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.444444}(101-110)% increased Energy Shield\n{prefix}{desecrated}{range:0}+(43-46) to Spirit\n{tags:attribute}{suffix}{range:1}+(31-33) to Intelligence\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{suffix}{range:1}+(36-40)% to Cold Resistance\nCorrupted"
    },
    {
      "slot": "Gloves",
      "rarity": "UNIQUE",
      "name": "Atziri's Acuity",
      "baseType": "Moulded Mitts",
      "itemLevel": 82,
      "quality": 0,
      "levelReq": 60,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [
        {
          "name": "Armour",
          "value": "231"
        }
      ],
      "implicits": [
        {
          "text": "+13% to Chaos Resistance",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "40% increased effect of Arcane Surge on you",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Grants Skill: Level 19 Herald of the Royal Queen",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "159% increased Armour",
          "kind": null,
          "flags": []
        },
        {
          "text": "+136 to maximum Life",
          "kind": null,
          "flags": []
        },
        {
          "text": "Leech 10% of Physical Attack Damage as Life",
          "kind": null,
          "flags": []
        },
        {
          "text": "25% increased amount of Life Leeched",
          "kind": null,
          "flags": []
        },
        {
          "text": "10% of Physical damage dealt by your Hits causes Blood Loss",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [
        "Soul Core of Tacati",
        "Kurgal's Gaze"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [
        "Level 19 Herald of the Royal Queen"
      ],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Gloves/Uniques/AtzirisAcuity.webp",
      "rawText": "Rarity: UNIQUE\nAtziri's Acuity\nMoulded Mitts\nArmour: 231\nUnique ID: c63223080c100f80de808fdb1c43a6502a7a41fed4143aaf01a64bfbb25e2a34\nItem Level: 82\nQuality: 0\nSockets: S S\nRune: Soul Core of Tacati\nRune: Kurgal's Gaze\nLevelReq: 60\nImplicits: 3\n{enchant}{rune}+13% to Chaos Resistance\n{enchant}{rune}40% increased effect of Arcane Surge on you\nGrants Skill: Level 19 Herald of the Royal Queen\n{tags:defences,armour}{range:0.18}(150-200)% increased Armour\n{tags:resource,life}{range:0.72}+(100-150) to maximum Life\n{tags:resource,life,physical,attack}Leech 10% of Physical Attack Damage as Life\n{tags:resource,mutatedunique_vaal,life}{range:1}(20-25)% increased amount of Life Leeched\n10% of Physical damage dealt by your Hits causes Blood Loss\nCorrupted"
    },
    {
      "slot": "Boots",
      "rarity": "RARE",
      "name": "Torment League",
      "baseType": "Sekhema Sandals",
      "itemLevel": 80,
      "quality": 20,
      "levelReq": 80,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "195"
        }
      ],
      "implicits": [
        {
          "text": "+13% to Chaos Resistance",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "30% increased Movement Speed",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "96% increased Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+145 to maximum Life",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+37% to Fire Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+23% to Chaos Resistance",
          "kind": "suffix",
          "flags": [
            "crafted"
          ]
        },
        {
          "text": "49% increased Life Regeneration Rate while moving",
          "kind": "suffix",
          "flags": [
            "desecrated",
            "custom"
          ]
        }
      ],
      "runes": [
        "Soul Core of Tacati"
      ],
      "sockets": [
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Boots/Basetypes/BootsInt06.webp",
      "rawText": "Rarity: RARE\nTorment League\nSekhema Sandals\nEnergy Shield: 195\nUnique ID: 22b214e81e77e5b0a3bbf54e8ff308457333f3b2129ad999942692e88298c7f1\nCrafted: true\nPrefix: {range:0.5}MovementVelocity5\nPrefix: {range:0.263}IncreasedLife9\nPrefix: {range:0.5}LocalIncreasedEnergyShieldPercent7_\nSuffix: {crafted}{range:1}ChaosResist5\nSuffix: {range:0.25}FireResist7\nSuffix: None\nItem Level: 80\nQuality: 20\nSockets: S\nRune: Soul Core of Tacati\nLevelReq: 80\nImplicits: 1\n{enchant}{rune}+13% to Chaos Resistance\n{tags:speed}{prefix}30% increased Movement Speed\n{tags:defences,energy_shield}{prefix}{range:0.5}(92-100)% increased Energy Shield\n{tags:resource,life}{prefix}{range:0.263158}+(140-159) to maximum Life\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{suffix}{range:0.25}+(36-40)% to Fire Resistance\n{tags:chaos_resistance,chaos,resistance}{suffix}{crafted}{range:1}+(20-23)% to Chaos Resistance\n{tags:resource,unveiled_mod,ulaman_mod,life}{suffix}{desecrated}{custom}{range:0.9}(40-50)% increased Life Regeneration Rate while moving"
    },
    {
      "slot": "Amulet",
      "rarity": "RARE",
      "name": "Brood Locket",
      "baseType": "Solar Amulet",
      "itemLevel": 81,
      "quality": null,
      "levelReq": 60,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Allocates Shatter Palm",
          "kind": null,
          "flags": [
            "enchant"
          ]
        },
        {
          "text": "+15 to Spirit",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "50% increased maximum Energy Shield",
          "kind": "prefix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "43% increased Spell Damage",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+3 to Level of all Spell Skills",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "40% increased Critical Hit Chance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "20% increased Cast Speed",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "20% to Maximum Quality",
          "kind": "prefix",
          "flags": [
            "fractured",
            "custom"
          ]
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Amulets/Basetypes/SolarAmulet.webp",
      "rawText": "Rarity: RARE\nBrood Locket\nSolar Amulet\nUnique ID: c34772533b802a427e5fd3a59500fda1ecdeab815010ae46ef31e6855c62c5a7\nCrafted: true\nPrefix: {desecrated}{range:0.667}SpellDamage6\nPrefix: {fractured}{range:1}IncreasedEnergyShieldPercent7\nPrefix: None\nSuffix: {range:1}CastSpeedJewellery5\nSuffix: {range:1}CriticalStrikeChance6\nSuffix: {range:0.5}GlobalSpellGemsLevel3\nCatalyst: Sibilant\nCatalystQuality: 40\nItem Level: 81\nLevelReq: 60\nImplicits: 2\n{enchant}Allocates Shatter Palm\n{range:1}+(10-15) to Spirit\n{tags:defences,energy_shield}{prefix}{fractured}{range:1}(45-50)% increased maximum Energy Shield\n{tags:caster_damage,damage,caster}{prefix}{desecrated}{range:0.666667}(39-45)% increased Spell Damage\n{tags:caster,gem}{suffix}+3 to Level of all Spell Skills\n{tags:critical}{suffix}{range:1}(35-40)% increased Critical Hit Chance\n{tags:caster_speed,caster,speed}{suffix}{range:1}(19-20)% increased Cast Speed\n{prefix}{fractured}{custom}20% to Maximum Quality"
    },
    {
      "slot": "Ring 1",
      "rarity": "UNIQUE",
      "name": "Grip of Kulemak",
      "baseType": "Abyssal Signet",
      "itemLevel": 82,
      "quality": null,
      "levelReq": 0,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [
        {
          "text": "Inflict Abyssal Wasting on Hit",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "36% increased Critical Hit Chance",
          "kind": null,
          "flags": []
        },
        {
          "text": "24% reduced Presence Area of Effect",
          "kind": null,
          "flags": []
        },
        {
          "text": "27% reduced Light Radius",
          "kind": null,
          "flags": []
        },
        {
          "text": "Targets affected by Abyssal Wasting you inflict are Hindered",
          "kind": null,
          "flags": []
        },
        {
          "text": "Debuffs you inflict have 14% increased Slow Magnitude",
          "kind": null,
          "flags": []
        },
        {
          "text": "12% reduced Slowing Potency of Debuffs on You",
          "kind": null,
          "flags": []
        },
        {
          "text": "20% chance to gain Onslaught for 3 seconds when you kill an enemy affected by Abyssal Wasting",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Rings/Uniques/TokenOfPassage05.webp",
      "rawText": "Rarity: UNIQUE\nGrip of Kulemak\nAbyssal Signet\nUnique ID: 9f8bdd14c25770578e54f4370173a48165ef46a208fa1722ef372d77328a348b\nItem Level: 82\nLevelReq: 0\nImplicits: 1\nInflict Abyssal Wasting on Hit\n{tags:critical}{range:0.733333}(25-40)% increased Critical Hit Chance\n{tags:aura}{range:0.4}(20-30)% reduced Presence Area of Effect\n{range:0.7}(20-30)% reduced Light Radius\nTargets affected by Abyssal Wasting you inflict are Hindered\n{range:0.25}Debuffs you inflict have (12-20)% increased Slow Magnitude\n{range:0.2}(10-20)% reduced Slowing Potency of Debuffs on You\n{tags:attack}20% chance to gain Onslaught for 3 seconds when you kill an\nenemy affected by Abyssal Wasting"
    },
    {
      "slot": "Ring 2",
      "rarity": "RARE",
      "name": "Torment Gyre",
      "baseType": "Sapphire Ring",
      "itemLevel": 79,
      "quality": null,
      "levelReq": 56,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "+27% to Cold Resistance",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "Adds 5 to 8 Physical Damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+99 to maximum Life",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "21% increased Critical Hit Chance for Spells",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "24% increased Critical Spell Damage Bonus",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+13% to all Elemental Resistances",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "18% increased Spell Damage while on Full Energy Shield",
          "kind": "prefix",
          "flags": [
            "desecrated",
            "custom"
          ]
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/SapphireRing.webp",
      "rawText": "Rarity: RARE\nTorment Gyre\nSapphire Ring\nUnique ID: 9c9ddb293ae4d2d5a5d3fd19d4678adab883aab5ebbc386686ef590fc34008f9\nCrafted: true\nPrefix: {range:0.5,0}AddedPhysicalDamage4\nPrefix: {range:1}IncreasedLife6\nPrefix: None\nSuffix: {range:0.667}SpellCriticalStrikeMultiplierRing5\nSuffix: {range:1}SpellCriticalStrikeChanceRing5\nSuffix: {range:0.5}AllResistances4\nCatalyst: Sibilant\nCatalystQuality: 20\nItem Level: 79\nLevelReq: 56\nImplicits: 1\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{range:0.7}+(20-30)% to Cold Resistance\n{tags:physical_damage,damage,physical,attack}{prefix}Adds 5 to 8 Physical Damage to Attacks\n{tags:resource,life}{prefix}{range:1}+(80-99) to maximum Life\n{tags:caster_critical,caster,critical}{suffix}{range:1}(19-21)% increased Critical Hit Chance for Spells\n{tags:caster_critical,caster,critical}{suffix}{range:0.666667}(22-25)% increased Critical Spell Damage Bonus\n{tags:cold_resistance,elemental_resistance,fire_resistance,lightning_resistance,elemental,fire,cold,lightning,resistance}{suffix}{range:0.5}+(12-14)% to all Elemental Resistances\n{tags:caster_damage,unveiled_mod,kurgal_mod,damage,caster}{prefix}{desecrated}{custom}{range:0.3}(15-25)% increased Spell Damage while on Full Energy Shield"
    },
    {
      "slot": "Belt",
      "rarity": "UNIQUE",
      "name": "Mageblood",
      "baseType": "Utility Belt",
      "itemLevel": 80,
      "quality": null,
      "levelReq": 55,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [
        {
          "name": "Charm Slots",
          "value": "2"
        }
      ],
      "implicits": [
        {
          "text": "Has 2 Charm Slots",
          "kind": null,
          "flags": []
        },
        {
          "text": "20% of Flask Recovery applied Instantly",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "All Mage's Legacies have 27% increased effect per duplicate Mage's Legacy you have",
          "kind": null,
          "flags": []
        },
        {
          "text": "Legacy of Silver",
          "kind": null,
          "flags": []
        },
        {
          "text": "Legacy of Quicksilver",
          "kind": null,
          "flags": []
        },
        {
          "text": "Legacy of Bismuth",
          "kind": null,
          "flags": []
        },
        {
          "text": "Legacy of Diamond",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Mageblood.webp",
      "rawText": "Rarity: UNIQUE\nMageblood\nUtility Belt\nCharm Slots: 2\nUnique ID: 6b8e02c4b900dbb8db33c79bbca636bf4b22ad11c40d98d69f23056712958c3c\nItem Level: 80\nLevelReq: 55\nImplicits: 2\n{tags:charm}Has 2 Charm Slots\n20% of Flask Recovery applied Instantly\n{range:0.08}All Mage's Legacies have (25-50)% increased effect per duplicate Mage's Legacy you have\nLegacy of Silver\nLegacy of Quicksilver\nLegacy of Bismuth\nLegacy of Diamond"
    },
    {
      "slot": "Charm 1",
      "rarity": "MAGIC",
      "name": "Sunburst Stone Charm of the Bottomless",
      "baseType": "Stone Charm",
      "itemLevel": 81,
      "quality": 0,
      "levelReq": 60,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Used when you become Stunned",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "Also grants 439 Guard",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "51% increased Charges gained",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Basetypes/StoneCharm.webp",
      "rawText": "Rarity: MAGIC\nSunburst Stone Charm of the Bottomless\nUnique ID: 0b9a6862b01839dd488df127eb1a5e7ba397fa11543a0ec20c1ffa84a138e73c\nCrafted: true\nPrefix: {range:0.579}CharmGuardWhileActive6\nSuffix: {range:0.571}FlaskChargesAddedIncreasePercent4_\nItem Level: 81\nQuality: 0\nLevelReq: 60\nImplicits: 1\nUsed when you become Stunned\n{tags:charm}{prefix}{range:0.57931}Also grants (355-500) Guard\n{tags:flask}{suffix}{range:0.571429}(47-54)% increased Charges gained"
    },
    {
      "slot": "Charm 2",
      "rarity": "MAGIC",
      "name": "Clinician's Thawing Charm of the Bountiful",
      "baseType": "Thawing Charm",
      "itemLevel": 80,
      "quality": 0,
      "levelReq": 48,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Used when you become Frozen",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "32% increased Duration",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "52% increased maximum Charges",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Basetypes/ThawingCharm.webp",
      "rawText": "Rarity: MAGIC\nClinician's Thawing Charm of the Bountiful\nUnique ID: 0cc0f1ca583f068ee4c261c7062dc1c10b951c6763467d1b5f77c9c89010c10c\nCrafted: true\nPrefix: {range:0.25}CharmIncreasedDuration4\nSuffix: {range:0.714}FlaskExtraCharges4__\nItem Level: 80\nQuality: 0\nLevelReq: 48\nImplicits: 1\nUsed when you become Frozen\n{tags:charm}{prefix}{range:0.25}(31-35)% increased Duration\n{tags:flask}{suffix}{range:0.714286}(47-54)% increased maximum Charges"
    },
    {
      "slot": "Charm 3",
      "rarity": "MAGIC",
      "name": "Analyst's Silver Charm of the Bountiful",
      "baseType": "Silver Charm",
      "itemLevel": 79,
      "quality": 12,
      "levelReq": 37,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Used when you are affected by a Slow",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "25% increased Duration",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "53% increased maximum Charges",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Basetypes/SilverCharm.webp",
      "rawText": "Rarity: MAGIC\nAnalyst's Silver Charm of the Bountiful\nUnique ID: bb74bd6da66fc420904c9d4ce8c7260cb4cc3ff33d2eba2c53132b530cbf56c7\nCrafted: true\nPrefix: {range:1}CharmIncreasedDuration2\nSuffix: {range:0.857}FlaskExtraCharges4__\nItem Level: 79\nQuality: 12\nLevelReq: 37\nImplicits: 1\nUsed when you are affected by a Slow\n{tags:charm}{prefix}{range:1}(21-25)% increased Duration\n{tags:flask}{suffix}{range:0.857143}(47-54)% increased maximum Charges"
    },
    {
      "slot": "Flask 1",
      "rarity": "MAGIC",
      "name": "Potent Ultimate Life Flask of the Bountiful",
      "baseType": "Ultimate Life Flask",
      "itemLevel": 80,
      "quality": 20,
      "levelReq": 60,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [],
      "explicits": [
        {
          "text": "73% increased Amount Recovered",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "47% increased maximum Charges",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Flasks/Basetypes/FlaskLife09.webp",
      "rawText": "Rarity: MAGIC\nPotent Ultimate Life Flask of the Bountiful\nUnique ID: b31992a58240f4745abb666c86b1e130065eb6211ee083af4ca43be33ac97c90\nCrafted: true\nPrefix: {range:0.5}FlaskIncreasedRecoveryAmount7\nSuffix: {range:0}FlaskExtraCharges4__\nItem Level: 80\nQuality: 20\nLevelReq: 60\nImplicits: 0\n{tags:flask}{prefix}{range:0.5}(71-75)% increased Amount Recovered\n{tags:flask}{suffix}{range:0}(47-54)% increased maximum Charges"
    }
  ],
  "jewels": [
    {
      "slot": "Jewel 1",
      "rarity": "UNIQUE",
      "name": "Undying Hate",
      "baseType": "Timeless Jewel",
      "itemLevel": 83,
      "quality": null,
      "levelReq": 0,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [],
      "explicits": [
        {
          "text": "Passives in radius are Conquered by the Abyssals",
          "kind": null,
          "flags": []
        },
        {
          "text": "Desecration makes this item unstable",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "rawText": "Rarity: UNIQUE\nUndying Hate\nTimeless Jewel\nUnique ID: b2cc1d0a5d1d9ae379f60be6bed1cff75c2c72c9a7828a70594a262c1d2fe62a\nItem Level: 83\nLevelReq: 0\nRadius: Very Large\nImplicits: 0\n{tags:red_herring}Glorifying the defilement of 30202 souls in tribute to Tecrod\nPassives in radius are Conquered by the Abyssals\nDesecration makes this item unstable\n{tags:red_herring}Historic",
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Jewels/Uniques/UndyingHatred.webp"
    },
    {
      "slot": "Jewel 2",
      "rarity": "RARE",
      "name": "Foe Essence",
      "baseType": "Time-Lost Ruby",
      "itemLevel": 43,
      "quality": null,
      "levelReq": 0,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [],
      "explicits": [
        {
          "text": "+1 Suffix Modifier allowed",
          "kind": "prefix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "3% increased Armour",
          "kind": "prefix",
          "flags": [
            "custom"
          ]
        },
        {
          "text": "9% increased Critical Damage Bonus",
          "kind": "suffix",
          "flags": [
            "custom"
          ]
        },
        {
          "text": "4% increased Life Regeneration rate",
          "kind": "suffix",
          "flags": [
            "desecrated",
            "custom"
          ]
        },
        {
          "text": "8% increased Stun Buildup",
          "kind": "suffix",
          "flags": [
            "custom"
          ]
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "rawText": "Rarity: RARE\nFoe Essence\nTime-Lost Ruby\nUnique ID: 457e4780a42cb00882f0e59c1a8fbbd1a514f65518963016060211c3cd3adf51\nCrafted: true\nPrefix: {fractured}{range:0.5}CraftedJewelAdditionalSuffixAllowed\nPrefix: None\nSuffix: None\nSuffix: None\nSuffix: None\nItem Level: 43\nLevelReq: 0\nRadius: Small\nImplicits: 0\n{prefix}{fractured}+1 Suffix Modifier allowed\n{tags:defences,armour}{prefix}{custom}3% increased Armour\n{tags:damage,critical}{suffix}{custom}9% increased Critical Damage Bonus\n{tags:resource,life}{suffix}{desecrated}{custom}4% increased Life Regeneration rate\n{suffix}{custom}8% increased Stun Buildup",
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Jewels/SpecialRubyJewel.webp"
    },
    {
      "slot": "Jewel 3",
      "rarity": "RARE",
      "name": "Loath Essence",
      "baseType": "Ruby",
      "itemLevel": 40,
      "quality": null,
      "levelReq": 0,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "+6% to Fire Resistance",
          "kind": null,
          "flags": [
            "enchant"
          ]
        }
      ],
      "explicits": [
        {
          "text": "16% increased Critical Damage Bonus",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "13% increased Stun Buildup",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "11% increased Ignite Magnitude",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "8% increased Global Physical Damage",
          "kind": "prefix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "rawText": "Rarity: RARE\nLoath Essence\nRuby\nUnique ID: 3cf71628b2057a25a0ec5997010ea71952dcb6305161db01f9022a9de4c93e67\nCrafted: true\nPrefix: {range:0.75}JewelIgniteEffect\nPrefix: {range:0}JewelPhysicalDamage\nSuffix: {range:0.167}JewelStunBuildup\nSuffix: {range:0.667}JewelCriticalDamage\nItem Level: 40\nLevelReq: 0\nImplicits: 1\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{enchant}{range:0.2}+(5-10)% to Fire Resistance\n{tags:damage,critical}{suffix}{range:0.666667}(12-18)% increased Critical Damage Bonus\n{suffix}{range:0.166667}(12-18)% increased Stun Buildup\n{tags:elemental_damage,damage,elemental,fire,ailment}{prefix}{range:0.75}(8-12)% increased Ignite Magnitude\n{tags:physical_damage,damage,physical}{prefix}{range:0}(8-12)% increased Global Physical Damage\nCorrupted",
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Jewels/RubyJewel.webp"
    },
    {
      "slot": "Jewel 4",
      "rarity": "UNIQUE",
      "name": "Pale Sovereign's Demand",
      "baseType": "Diamond",
      "itemLevel": 82,
      "quality": null,
      "levelReq": 0,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [],
      "explicits": [
        {
          "text": "Grants Lesser Impact Affinity",
          "kind": null,
          "flags": []
        },
        {
          "text": "Grants Moderate Hunger Affinity",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "rawText": "Rarity: UNIQUE\nPale Sovereign's Demand\nDiamond\nUnique ID: 67222184352402a78c69a954dada8b3cd0782778b632e55a073015a833f54fdf\nItem Level: 82\nLevelReq: 0\nLimited to: 1\nImplicits: 0\nGrants Lesser Impact Affinity\nGrants Moderate Hunger Affinity",
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Jewels/Uniques/ConquerorsDemand.webp"
    },
    {
      "slot": "Jewel 5",
      "rarity": "RARE",
      "name": "Loath Splinter",
      "baseType": "Ruby",
      "itemLevel": 72,
      "quality": null,
      "levelReq": 0,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "+7% to Cold Resistance",
          "kind": null,
          "flags": [
            "enchant"
          ]
        }
      ],
      "explicits": [
        {
          "text": "18% increased Critical Damage Bonus",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "17% increased Stun Buildup",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "11% increased Global Physical Damage",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "11% increased Damage while Shapeshifted",
          "kind": "prefix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "rawText": "Rarity: RARE\nLoath Splinter\nRuby\nUnique ID: 72cfb2edfdee5482b6e605efa5b9221ac9f9e67ca8d133db6c7dc48e842bca1e\nCrafted: true\nPrefix: {range:0.75}JewelPhysicalDamage\nPrefix: {range:0.6}JewelShapeshiftDamage\nSuffix: {range:1}JewelCriticalDamage\nSuffix: {range:0.833}JewelStunBuildup\nItem Level: 72\nLevelReq: 0\nImplicits: 1\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{enchant}{range:0.4}+(5-10)% to Cold Resistance\n{tags:damage,critical}{suffix}{range:1}(12-18)% increased Critical Damage Bonus\n{suffix}{range:0.833333}(12-18)% increased Stun Buildup\n{tags:physical_damage,damage,physical}{prefix}{range:0.75}(8-12)% increased Global Physical Damage\n{tags:damage}{prefix}{range:0.6}(5-15)% increased Damage while Shapeshifted\nCorrupted",
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Jewels/RubyJewel.webp"
    }
  ],
  "weaponSet": 1,
  "weaponSetCount": 2,
  "skillGroups": [
    {
      "index": 1,
      "label": "Life Remnants",
      "enabled": true,
      "isMain": false,
      "source": "Tree:8415",
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Life Remnants",
          "gemId": "Metadata/Items/Gem/SkillGemAscendancyLifeRemnants",
          "skillId": "LifeRemnantsPlayer",
          "variantId": "AscendancyLifeRemnants",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/BloodChannel.webp"
        },
        {
          "name": "Harmonic Remnants II",
          "gemId": "Metadata/Items/Gem/SupportGemDissipateTwo",
          "skillId": "SupportFleetingRemnantsPlayerTwo",
          "variantId": "FleetingRemnantsSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/rushedremnantssupport.webp"
        },
        {
          "name": "Abundant Remnants II",
          "gemId": "Metadata/Items/Gems/SupportGemAdditionalRemnantTwo",
          "skillId": "SupportAdditionalRemnantTwoPlayer",
          "variantId": "AdditionalRemnantTwoSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/additionalremnantsupport.webp"
        },
        {
          "name": "Remnant Potency",
          "gemId": "Metadata/Items/Gem/SupportGemInterlude",
          "skillId": "SupportInterludePlayer",
          "variantId": "RemnantPotencySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/interludesupport.webp"
        },
        {
          "name": "Vitality I",
          "gemId": "Metadata/Items/Gems/SupportGemVitality",
          "skillId": "SupportVitalityPlayer",
          "variantId": "VitalitySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/vitalitysupport.webp"
        },
        {
          "name": "Mysticism I",
          "gemId": "Metadata/Items/Gem/SupportGemMysticism",
          "skillId": "SupportMysticismPlayer",
          "variantId": "MysticismSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/mysticismsupport.webp"
        }
      ]
    },
    {
      "index": 2,
      "label": "Exsanguinate",
      "enabled": true,
      "isMain": false,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Exsanguinate",
          "gemId": "Metadata/Items/Gems/SkillGemExsanguinate",
          "skillId": "ExsanguinatePlayer",
          "variantId": "Exsanguinate",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/BloodTendrilsSkill.webp"
        },
        {
          "name": "Pin",
          "gemId": "Metadata/Items/Gems/SupportGemPin",
          "skillId": "SupportPinPlayer",
          "variantId": "PinSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/pinsupport.webp"
        },
        {
          "name": "Stun II",
          "gemId": "Metadata/Items/Gems/SupportGemOverpowerTwo",
          "skillId": "SupportStunPlayerTwo",
          "variantId": "StunSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/overpowersupport.webp"
        },
        {
          "name": "Pure Brutality",
          "gemId": "Metadata/Items/Gems/SupportGemBrutalityThree",
          "skillId": "SupportBrutalityPlayerThree",
          "variantId": "BrutalitySupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/brutalitysupport.webp"
        },
        {
          "name": "Zenith II",
          "gemId": "Metadata/Items/Gem/SupportGemZenithTwo",
          "skillId": "SupportZenithPlayerTwo",
          "variantId": "ZenithSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/manatenancesupport.webp"
        },
        {
          "name": "Dominus' Grasp",
          "gemId": "Metadata/Items/Gem/SupportGemPietysMercy",
          "skillId": "SupportPietysMercyPlayer",
          "variantId": "PietysMercySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/blankgreensupport.webp"
        }
      ]
    },
    {
      "index": 3,
      "label": "Unleash",
      "enabled": true,
      "isMain": false,
      "source": "Item:16:Screamcatcher, Roaring Staff",
      "slot": "Weapon 1",
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Unleash",
          "gemId": "Metadata/items/Gems/SkillGemStaffUnleash",
          "skillId": "UnleashPlayer",
          "variantId": "Unleash",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/sorceresstemporalistunleash.webp"
        },
        {
          "name": "Reprieve",
          "gemId": "Metadata/Items/Gems/SupportGemReprieve",
          "skillId": "SupportReprievePlayer",
          "variantId": "ReprieveSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/reprievesupport.webp"
        },
        {
          "name": "Magnified Area II",
          "gemId": "Metadata/Items/Gems/SupportGemMagnifiedEffectTwo",
          "skillId": "SupportMagnifiedAreaPlayerTwo",
          "variantId": "MagnifiedAreaSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/increasedareaofeffectsupport.webp"
        },
        {
          "name": "Rapid Casting II",
          "gemId": "Metadata/Items/Gems/SupportGemArcaneTempoTwo",
          "skillId": "SupportRapidCastingPlayerTwo",
          "variantId": "RapidCastingSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/fastercastsupport.webp"
        },
        {
          "name": "Cooldown Recovery II",
          "gemId": "Metadata/Items/Gems/SupportGemIngenuityTwo",
          "skillId": "SupportCooldownRecoveryPlayerTwo",
          "variantId": "CooldownRecoverySupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/cooldownreductionsupport.webp"
        }
      ]
    },
    {
      "index": 4,
      "label": "Eternal Screams",
      "enabled": true,
      "isMain": false,
      "source": "Item:16:Screamcatcher, Roaring Staff",
      "slot": "Weapon 1",
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Eternal Screams",
          "gemId": "Metadata/Items/Gems/SkillGemEternalScreams",
          "skillId": "EternalScreamsPlayer",
          "variantId": "EternalScreams",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/screamcatcher.webp"
        },
        {
          "name": "Pure Brutality",
          "gemId": "Metadata/Items/Gems/SupportGemBrutalityThree",
          "skillId": "SupportBrutalityPlayerThree",
          "variantId": "BrutalitySupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/brutalitysupport.webp"
        },
        {
          "name": "Heft",
          "gemId": "Metadata/Items/Gem/SupportGemHeft",
          "skillId": "SupportHeftPlayer",
          "variantId": "HeftSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/heftsupport.webp"
        },
        {
          "name": "Physical Mastery",
          "gemId": "Metadata/Items/Gems/SupportGemPhysicalMastery",
          "skillId": "SupportPhysicalMasteryPlayer",
          "variantId": "PhysicalMasterySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/physicalmasterysupport.webp"
        },
        {
          "name": "Zenith I",
          "gemId": "Metadata/Items/Gem/SupportGemZenith",
          "skillId": "SupportZenithPlayer",
          "variantId": "ZenithSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/manatenancesupport.webp"
        },
        {
          "name": "Bone Shrapnel",
          "gemId": "Metadata/Items/Gem/SupportGemBoneShrapnel",
          "skillId": "SupportBoneShrapnelPlayer",
          "variantId": "BoneShrapnelSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/boneshrapnelskillicon.webp"
        }
      ]
    },
    {
      "index": 5,
      "label": "Herald of the Royal Queen",
      "enabled": true,
      "isMain": false,
      "source": "Item:15:Atziri's Acuity, Moulded Mitts",
      "slot": "Gloves",
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Herald of the Royal Queen",
          "gemId": "Metadata/Items/Gems/SkillGemUniqueAtziriHerald",
          "skillId": "UniqueAtziriHeraldPlayer",
          "variantId": "UniqueAtziriHerald",
          "level": 19,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/atziriheraldofblood.webp"
        },
        {
          "name": "Pin",
          "gemId": "Metadata/Items/Gems/SupportGemPin",
          "skillId": "SupportPinPlayer",
          "variantId": "PinSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/pinsupport.webp"
        },
        {
          "name": "Stun II",
          "gemId": "Metadata/Items/Gems/SupportGemOverpowerTwo",
          "skillId": "SupportStunPlayerTwo",
          "variantId": "StunSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/overpowersupport.webp"
        },
        {
          "name": "Life Leech III",
          "gemId": "Metadata/Items/Gems/SupportGemLifeThiefThree",
          "skillId": "SupportLifeLeechPlayerThree",
          "variantId": "LifeLeechSupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/lifeleechsupport.webp"
        },
        {
          "name": "Magnified Area II",
          "gemId": "Metadata/Items/Gems/SupportGemMagnifiedEffectTwo",
          "skillId": "SupportMagnifiedAreaPlayerTwo",
          "variantId": "MagnifiedAreaSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/increasedareaofeffectsupport.webp"
        }
      ]
    },
    {
      "index": 6,
      "label": "Bone Cage",
      "enabled": true,
      "isMain": false,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Bone Cage",
          "gemId": "Metadata/Items/Gem/SkillGemBoneCage",
          "skillId": "BoneCagePlayer",
          "variantId": "BoneCage",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonecage.webp"
        },
        {
          "name": "Spell Cascade",
          "gemId": "Metadata/Items/Gem/SupportGemSpellCascade",
          "skillId": "SupportSpellCascadePlayer",
          "variantId": "SpellCascadeSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/spellcascadesupport.webp"
        },
        {
          "name": "Pin",
          "gemId": "Metadata/Items/Gems/SupportGemPin",
          "skillId": "SupportPinPlayer",
          "variantId": "PinSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/pinsupport.webp"
        },
        {
          "name": "Relentless Stun",
          "gemId": "Metadata/Items/Gems/SupportGemOverpowerThree",
          "skillId": "SupportStunPlayerThree",
          "variantId": "StunSupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/overpowersupport.webp"
        },
        {
          "name": "Pinned",
          "gemId": "Metadata/Items/Gems/SupportGemPinned",
          "skillId": "SupportPinnedPlayer",
          "variantId": "PinnedSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/pinnedsupport.webp"
        },
        {
          "name": "Sitting Duck",
          "gemId": "Metadata/Items/Gems/SupportGemSittingDuck",
          "skillId": "SupportSittingDuckPlayer",
          "variantId": "SittingDuckSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/sittingducksupport.webp"
        }
      ]
    },
    {
      "index": 7,
      "label": "Blasphemy",
      "enabled": true,
      "isMain": false,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Blasphemy",
          "gemId": "Metadata/Items/Gems/SkillGemBlasphemy",
          "skillId": "BlasphemyPlayer",
          "variantId": "Blasphemy",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchblasphemy.webp"
        },
        {
          "name": "Temporal Chains",
          "gemId": "Metadata/Items/Gems/SkillGemTemporalChains",
          "skillId": "TemporalChainsPlayer",
          "variantId": "TemporalChains",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/temporalchains.webp"
        },
        {
          "name": "Ritualistic Curse",
          "gemId": "Metadata/Items/Gem/SupportGemRitualisticCurse",
          "skillId": "SupportRitualisticCursePlayer",
          "variantId": "RitualisticCurseSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/ritualisticcursesupport.webp"
        },
        {
          "name": "Magnified Area II",
          "gemId": "Metadata/Items/Gems/SupportGemMagnifiedEffectTwo",
          "skillId": "SupportMagnifiedAreaPlayerTwo",
          "variantId": "MagnifiedAreaSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/increasedareaofeffectsupport.webp"
        },
        {
          "name": "Slow Potency",
          "gemId": "Metadata/Items/Gems/SupportGemEncumbrance",
          "skillId": "SupportSlowPotencyPlayer",
          "variantId": "SlowPotencySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/encumberancesupport.webp"
        },
        {
          "name": "Vitality II",
          "gemId": "Metadata/Items/Gems/SupportGemVitalityTwo",
          "skillId": "SupportVitalityPlayerTwo",
          "variantId": "VitalitySupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/vitalitysupport.webp"
        }
      ]
    },
    {
      "index": 8,
      "label": "Bonestorm",
      "enabled": true,
      "isMain": true,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Bonestorm",
          "gemId": "Metadata/Items/Gem/SkillGemBonestorm",
          "skillId": "BonestormPlayer",
          "variantId": "Bonestorm",
          "level": 20,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp"
        },
        {
          "name": "Burgeon II",
          "gemId": "Metadata/Items/Gem/SupportGemBurgeonTwo",
          "skillId": "SupportBurgeonPlayerTwo",
          "variantId": "BurgeonSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/channellingdamagesupport.webp"
        },
        {
          "name": "Pure Brutality",
          "gemId": "Metadata/Items/Gems/SupportGemBrutalityThree",
          "skillId": "SupportBrutalityPlayerThree",
          "variantId": "BrutalitySupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/brutalitysupport.webp"
        },
        {
          "name": "Heft",
          "gemId": "Metadata/Items/Gem/SupportGemHeft",
          "skillId": "SupportHeftPlayer",
          "variantId": "HeftSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/heftsupport.webp"
        },
        {
          "name": "Considered Casting",
          "gemId": "Metadata/Items/Gem/SupportGemConsideredCasting",
          "skillId": "SupportConsideredCastingPlayer",
          "variantId": "ConsideredCastingSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/consideredcastingsupport.webp"
        },
        {
          "name": "Efficiency II",
          "gemId": "Metadata/Items/Gems/SupportGemInspirationTwo",
          "skillId": "SupportEfficiencyPlayerTwo",
          "variantId": "EfficiencySupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/inspiration.webp"
        }
      ]
    },
    {
      "index": 9,
      "label": "Vulnerability",
      "enabled": true,
      "isMain": false,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Vulnerability",
          "gemId": "Metadata/Items/Gems/SkillGemVulnerability",
          "skillId": "VulnerabilityPlayer",
          "variantId": "Vulnerability",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/vulnerability.webp"
        },
        {
          "name": "Cursed Ground",
          "gemId": "Metadata/Items/Gem/SupportGemCursedGround",
          "skillId": "SupportCursedGroundPlayer",
          "variantId": "CursedGroundSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/cursedgroundsupport.webp"
        },
        {
          "name": "Expand",
          "gemId": "Metadata/Items/Gems/SupportGemExpand",
          "skillId": "SupportExpandPlayer",
          "variantId": "ExpandSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/expandsupport.webp"
        },
        {
          "name": "Heightened Curse",
          "gemId": "Metadata/Items/Gems/SupportGemHeightenedCurse",
          "skillId": "SupportCurseEffectPlayer",
          "variantId": "CurseEffectSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/curseeffectsupport.webp"
        },
        {
          "name": "Efficiency II",
          "gemId": "Metadata/Items/Gems/SupportGemInspirationTwo",
          "skillId": "SupportEfficiencyPlayerTwo",
          "variantId": "EfficiencySupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/inspiration.webp"
        }
      ]
    },
    {
      "index": 10,
      "label": "Ravenous Swarm",
      "enabled": true,
      "isMain": false,
      "source": null,
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Ravenous Swarm",
          "gemId": "Metadata/Items/Gem/SkillGemRavenousSwarm",
          "skillId": "RavenousSwarmPlayer",
          "variantId": "RavenousSwarm",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchravenousswarm.webp"
        },
        {
          "name": "Uruk's Smelting",
          "gemId": "Metadata/Items/Gems/SupportGemUruksSmelting",
          "skillId": "SupportUruksSmeltingPlayer",
          "variantId": "UruksSmeltingSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/increasedarmourbreaksupport.webp"
        },
        {
          "name": "Corrosion",
          "gemId": "Metadata/Items/Gems/SupportGemCorrosion",
          "skillId": "SupportCorrosionPlayer",
          "variantId": "Corrosion",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/corrosionsupport.webp"
        },
        {
          "name": "Rapid Attacks II",
          "gemId": "Metadata/Items/Gems/SupportGemMartialTempoTwo",
          "skillId": "SupportRapidAttacksPlayerTwo",
          "variantId": "RapidAttacksSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/fasterattack.webp"
        },
        {
          "name": "Maim",
          "gemId": "Metadata/Items/Gems/SupportGemMaim",
          "skillId": "SupportMaimPlayer",
          "variantId": "MaimSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/maimsupport.webp"
        },
        {
          "name": "Physical Mastery",
          "gemId": "Metadata/Items/Gems/SupportGemPhysicalMastery",
          "skillId": "SupportPhysicalMasteryPlayer",
          "variantId": "PhysicalMasterySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/physicalmasterysupport.webp"
        }
      ]
    },
    {
      "index": 11,
      "label": "Exsanguinate",
      "enabled": true,
      "isMain": false,
      "source": "Tree:26282",
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Exsanguinate",
          "gemId": "Metadata/Items/Gems/SkillGemExsanguinate",
          "skillId": "ExsanguinatePlayer",
          "variantId": "Exsanguinate",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/BloodTendrilsSkill.webp"
        }
      ]
    }
  ],
  "passives": {
    "allocatedNodeIds": [
      52,
      344,
      1433,
      1506,
      1755,
      1823,
      2244,
      2254,
      2672,
      3165,
      3251,
      3472,
      4059,
      4061,
      4140,
      4739,
      4810,
      5284,
      5314,
      5501,
      7424,
      7554,
      7782,
      7855,
      8415,
      8616,
      8831,
      9654,
      10131,
      10295,
      10382,
      10398,
      11572,
      11679,
      12778,
      12851,
      13696,
      14082,
      14294,
      14354,
      14543,
      15287,
      15618,
      15782,
      15885,
      17386,
      17505,
      18845,
      21245,
      21984,
      22290,
      22314,
      22820,
      23039,
      23382,
      23416,
      23825,
      26282,
      26563,
      27491,
      27626,
      28087,
      28267,
      29009,
      29123,
      29432,
      29502,
      30762,
      31223,
      31238,
      32507,
      32745,
      32923,
      33229,
      33722,
      34570,
      36130,
      36302,
      36383,
      36994,
      37608,
      38615,
      39130,
      39131,
      40377,
      41645,
      41965,
      42339,
      43036,
      43964,
      44495,
      44733,
      45569,
      46213,
      46554,
      46572,
      46628,
      46819,
      47307,
      47759,
      47931,
      48343,
      48530,
      48552,
      48736,
      48805,
      48821,
      49123,
      49308,
      49363,
      49512,
      50104,
      50192,
      51184,
      51335,
      51968,
      52106,
      52660,
      52973,
      52977,
      54067,
      54447,
      55596,
      55625,
      56162,
      56640,
      57178,
      57555,
      57710,
      58183,
      58215,
      59093,
      59342,
      59362,
      59822,
      60974,
      61042,
      61179,
      61559,
      61905,
      61963,
      62388,
      62677,
      64756,
      64768,
      64770,
      64996
    ],
    "classStartNodeId": 54447,
    "ascendStartNodeId": 59822,
    "attributeOverride": {
      "strNodes": [
        3251,
        4059,
        5314,
        10131,
        10382,
        14543,
        29009,
        46554,
        48736,
        50104,
        59362,
        62677
      ],
      "dexNodes": [
        1433,
        15782,
        23382,
        31238,
        44495,
        44733,
        46628,
        48552,
        59093
      ],
      "intNodes": [
        4140,
        8616,
        11679,
        15885,
        33722,
        39131,
        46819,
        47931,
        49512,
        57710,
        61042
      ]
    },
    "variantOverrides": [
      {
        "nodeId": 7855,
        "effectId": 47471,
        "name": "Fire Tattoo of Ngamahu",
        "stats": [
          "+5% to Fire Resistance"
        ]
      },
      {
        "nodeId": 22820,
        "effectId": 53229,
        "name": "Sun Clan Relic",
        "stats": [
          "30% increased Charm Effect Duration",
          "+1 Charm Slot"
        ]
      },
      {
        "nodeId": 30762,
        "effectId": 24890,
        "name": "Lightning Tattoo of Tawhoa",
        "stats": [
          "+5% to Lightning Resistance"
        ]
      },
      {
        "nodeId": 52660,
        "effectId": 51539,
        "name": "Venom Draught of Stone",
        "stats": [
          "25% increased Stun Threshold"
        ]
      },
      {
        "nodeId": 61559,
        "effectId": 37405,
        "name": "Cold Tattoo of Tasalio",
        "stats": [
          "+5% to Cold Resistance"
        ]
      },
      {
        "nodeId": 61963,
        "effectId": 53541,
        "name": "Kaom's Lesson",
        "stats": [
          "30% increased Armour, Evasion and Energy Shield"
        ]
      },
      {
        "nodeId": 64768,
        "effectId": 37114,
        "name": "Goddess of Justice",
        "stats": [
          "30% increased Life Recovery from Flasks"
        ]
      }
    ],
    "jewelSockets": [
      {
        "nodeId": 344,
        "itemId": 1
      },
      {
        "nodeId": 21984,
        "itemId": 4
      },
      {
        "nodeId": 29123,
        "itemId": 2
      },
      {
        "nodeId": 36130,
        "itemId": 3
      },
      {
        "nodeId": 38615,
        "itemId": 5
      }
    ],
    "weaponSetNodes": [],
    "summary": {
      "keystones": [
        {
          "id": 52,
          "name": "Zealot's Oath",
          "stats": [
            "Excess Life Recovery from Regeneration is applied to Energy Shield",
            "Energy Shield does not Recharge"
          ]
        },
        {
          "id": 47759,
          "name": "Whispers of Doom",
          "stats": [
            "You can apply an additional Curse",
            "Double Activation Delay of Curses"
          ]
        },
        {
          "id": 49363,
          "name": "Wildsurge Incantation",
          "stats": [
            "Storm and Plant Spells:",
            "deal 50% more damage",
            "cost 50% less",
            "have 75% less duration"
          ]
        }
      ],
      "ascendancyNotables": [
        {
          "id": 8415,
          "name": "Sanguimancy",
          "stats": [
            "Skills gain a Base Life Cost equal to Base Mana Cost",
            "Grants Skill: Life Remnants"
          ],
          "ascendancyName": "Blood Mage"
        },
        {
          "id": 23416,
          "name": "Vitality Siphon",
          "stats": [
            "20% of Spell Damage Leeched as Life"
          ],
          "ascendancyName": "Blood Mage"
        },
        {
          "id": 26282,
          "name": "Blood Barbs",
          "stats": [
            "Grants Skill: Exsanguinate"
          ],
          "ascendancyName": "Blood Mage"
        },
        {
          "id": 31223,
          "name": "Crimson Power",
          "stats": [
            "Gain additional maximum Life equal to 100% of the Item Energy Shield on Equipped Body Armour"
          ],
          "ascendancyName": "Blood Mage"
        },
        {
          "id": 56162,
          "name": "Grasping Wounds",
          "stats": [
            "25% of Life Loss from Hits is prevented, then that much Life is lost over 4 seconds instead"
          ],
          "ascendancyName": "Blood Mage"
        }
      ],
      "notables": [
        {
          "id": 1506,
          "name": "Remnant Attraction",
          "stats": [
            "10% chance to create an additional Remnant",
            "Remnants can be collected from 50% further away"
          ]
        },
        {
          "id": 1823,
          "name": "Illuminated Crown",
          "stats": [
            "20% increased Light Radius",
            "70% increased Energy Shield from Equipped Helmet"
          ]
        },
        {
          "id": 2254,
          "name": "Pure Energy",
          "stats": [
            "30% increased maximum Energy Shield",
            "+10 to Intelligence"
          ]
        },
        {
          "id": 4810,
          "name": "Crypt Keeper",
          "stats": [
            "Every 3 seconds, Consume a Corpse in your Presence to gain 1 Defiler"
          ]
        },
        {
          "id": 5284,
          "name": "Shredding Force",
          "stats": [
            "10% increased Critical Damage Bonus for each Enemy you've Pinned in the past 8 seconds, up to 50%"
          ]
        },
        {
          "id": 5501,
          "name": "Critical Overload",
          "stats": [
            "20% increased Critical Spell Damage Bonus",
            "20% increased Spell Damage if you've dealt a Critical Hit Recently"
          ]
        },
        {
          "id": 7782,
          "name": "Touch of the Grave",
          "stats": [
            "Physical Spell Critical Hits build Pin"
          ]
        },
        {
          "id": 8831,
          "name": "Tempered Mind",
          "stats": [
            "15% increased effect of Fully Broken Armour",
            "+10 to Strength",
            "20% increased Physical Damage"
          ]
        },
        {
          "id": 10295,
          "name": "Overzealous",
          "stats": [
            "16% increased Cast Speed",
            "15% increased Mana Cost of Skills"
          ]
        },
        {
          "id": 10398,
          "name": "Sudden Escalation",
          "stats": [
            "8% increased Cast Speed if you've dealt a Critical Hit Recently",
            "25% increased Spell Damage if you've dealt a Critical Hit Recently"
          ]
        },
        {
          "id": 14294,
          "name": "Sacrificial Blood",
          "stats": [
            "15% increased Life Cost of Skills",
            "40% increased Spell Damage with Spells that cost Life"
          ]
        },
        {
          "id": 15287,
          "name": "Might of the Ossuary",
          "stats": [
            "Hits ignore Physical Damage Reduction of Pinned Enemy Monsters"
          ]
        },
        {
          "id": 26563,
          "name": "Bone Spike",
          "stats": [
            "Bone Spells remove 1 Defiler if able to gain 30% increased Critical Hit Chance"
          ]
        },
        {
          "id": 27491,
          "name": "Heavy Buffer",
          "stats": [
            "40% increased maximum Energy Shield",
            "5% of Damage taken bypasses Energy Shield"
          ]
        },
        {
          "id": 27626,
          "name": "Touch the Arcane",
          "stats": [
            "40% increased effect of Arcane Surge on you"
          ]
        },
        {
          "id": 28267,
          "name": "Desensitisation",
          "stats": [
            "25% increased Critical Damage Bonus",
            "Hits against you have 25% reduced Critical Damage Bonus"
          ]
        },
        {
          "id": 32507,
          "name": "Cut to the Bone",
          "stats": [
            "25% increased Critical Spell Damage Bonus",
            "40% increased Magnitude of Impales inflicted with Spells"
          ]
        },
        {
          "id": 33229,
          "name": "Bone Armour",
          "stats": [
            "Take -150 Physical Damage from Hits while you have Defiler",
            "Lose 1 Defiler when you take Physical Damage from a Hit"
          ]
        },
        {
          "id": 36302,
          "name": "Practiced Signs",
          "stats": [
            "8% increased Cast Speed"
          ]
        },
        {
          "id": 51184,
          "name": "Raw Power",
          "stats": [
            "20% increased Spell Damage",
            "+10 to Intelligence"
          ]
        },
        {
          "id": 51335,
          "name": "Affliction Enforcer",
          "stats": [
            "40% increased Flammability Magnitude",
            "20% increased Freeze Buildup",
            "20% increased chance to Shock"
          ]
        },
        {
          "id": 52977,
          "name": "Excruciation",
          "stats": [
            "30% increased Damage with Hits against Pinned Enemies",
            "Impales inflicted on targets Pinned by you have 50% increased Magnitude"
          ]
        },
        {
          "id": 58183,
          "name": "Ossification",
          "stats": [
            "Gain 15% of Damage as Extra Physical Damage against Pinned Enemies",
            "25% increased Physical Damage"
          ]
        },
        {
          "id": 58215,
          "name": "Sanguimantic Rituals",
          "stats": [
            "Regenerate 1% of maximum Life per second",
            "Arcane Surge grants more Life Regeneration Rate instead of Mana Regeneration Rate"
          ]
        },
        {
          "id": 64770,
          "name": "Morgana, the Storm Seer",
          "stats": [
            "+8% of Armour also applies to Elemental Damage",
            "10% faster start of Energy Shield Recharge",
            "You cannot be Electrocuted",
            "50% reduced effect of Shock on you"
          ]
        }
      ],
      "jewelSockets": [
        {
          "id": 344,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 21984,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 29123,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 36130,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 38615,
          "name": "Jewel Socket",
          "stats": []
        }
      ]
    }
  }
};
