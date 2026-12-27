import type { BuildDto } from '@poe2-twitch/shared';

/**
 * Second mock build generated from a real Path of Building 2 export.
 * Values mirror the EBS parser output (M4) so UI development does not depend on the backend.
 */
export const MOCK_BUILD_2: BuildDto = {
  "meta": {
    "className": "Monk",
    "ascendancy": "Acolyte of Chayula",
    "level": 100,
    "mainSkillGroup": 7,
    "mainSkillName": "Poisonburst Arrow",
    "treeVersion": "1_0",
    "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconDexIntFourb_Monk3.webp"
  },
  "stats": [
    {
      "key": "CombinedDPS",
      "value": 570492.47584235
    },
    {
      "key": "TotalDPS",
      "value": 0
    },
    {
      "key": "Speed",
      "value": 1.9728
    },
    {
      "key": "CritChance",
      "value": 8.97
    },
    {
      "key": "CritMultiplier",
      "value": 3.83
    },
    {
      "key": "HitChance",
      "value": 100
    },
    {
      "key": "Life",
      "value": 1
    },
    {
      "key": "EnergyShield",
      "value": 8337
    },
    {
      "key": "Mana",
      "value": 671
    },
    {
      "key": "Spirit",
      "value": 146
    },
    {
      "key": "SpiritUnreserved",
      "value": -125
    },
    {
      "key": "Armour",
      "value": 0
    },
    {
      "key": "Evasion",
      "value": 292
    },
    {
      "key": "Ward",
      "value": 0
    },
    {
      "key": "TotalEHP",
      "value": 25357.757496914
    },
    {
      "key": "PhysicalMaximumHitTaken",
      "value": 11580
    },
    {
      "key": "FireMaximumHitTaken",
      "value": 33087
    },
    {
      "key": "ColdMaximumHitTaken",
      "value": 33087
    },
    {
      "key": "LightningMaximumHitTaken",
      "value": 33087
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
      "value": -46
    },
    {
      "key": "FireResistOverCap",
      "value": 0
    },
    {
      "key": "ColdResistOverCap",
      "value": 0
    },
    {
      "key": "LightningResistOverCap",
      "value": 18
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
      "value": 1.688
    },
    {
      "key": "LifeRegenRecovery",
      "value": 54.6
    },
    {
      "key": "ManaRegenRecovery",
      "value": 42.7
    },
    {
      "key": "Str",
      "value": 59
    },
    {
      "key": "Dex",
      "value": 173
    },
    {
      "key": "Int",
      "value": 138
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
      "name": "Voltaxic Rift",
      "baseType": "Fanatic Bow",
      "itemLevel": 80,
      "quality": 20,
      "levelReq": 79,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [
        {
          "text": "Bonded: Gain 13% of Physical Damage as extra Chaos Damage",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 5% increased maximum Life",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 20% increased Projectile Speed",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bow Attacks fire an additional Arrow",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Leeches 8% of Physical Damage as Life",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Poisons you inflict deal Damage 10% slower",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Targets can be affected by +1 of your Poisons at the same time",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "Adds 1 to 484 Lightning Damage",
          "kind": null,
          "flags": []
        },
        {
          "text": "100% of Lightning Damage Converted to Chaos Damage",
          "kind": null,
          "flags": []
        },
        {
          "text": "14% increased Attack Speed",
          "kind": null,
          "flags": []
        },
        {
          "text": "Chaos Damage from Hits also Contributes to Shock Chance",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [
        "Countess Seske's Rune of Archery",
        "Idol of Thruldana",
        "Perfect Body Rune"
      ],
      "sockets": [
        "S",
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/Bows/Uniques/VoltaxicRift.webp",
      "rawText": "Rarity: UNIQUE\nVoltaxic Rift\nFanatic Bow\nUnique ID: 21aa770c39de9f4a554ad5d443d62f6a4f988cbba9fa851adb68eb1548651333\nItem Level: 80\nQuality: 20\nSockets: S S S\nRune: Countess Seske's Rune of Archery\nRune: Idol of Thruldana\nRune: Perfect Body Rune\nLevelReq: 79\nImplicits: 7\n{enchant}{rune}Bonded: Gain 13% of Physical Damage as extra Chaos Damage\n{enchant}{rune}Bonded: 5% increased maximum Life\n{enchant}{rune}Bonded: 20% increased Projectile Speed\n{enchant}{rune}Bow Attacks fire an additional Arrow\n{enchant}{rune}Leeches 8% of Physical Damage as Life\n{enchant}{rune}Poisons you inflict deal Damage 10% slower\n{enchant}{rune}Targets can be affected by +1 of your Poisons at the same time\n{tags:elemental_damage,damage,elemental,lightning,attack}{range:0.92}Adds 1 to (300-500) Lightning Damage\n{tags:chaos_damage,elemental_damage,damage,elemental,lightning,chaos}100% of Lightning Damage Converted to Chaos Damage\n{tags:attack,speed}{range:0.8}(10-15)% increased Attack Speed\n{tags:poison,elemental,lightning,chaos,ailment}Chaos Damage from Hits also Contributes to Shock Chance\nCorrupted"
    },
    {
      "slot": "Weapon 2",
      "rarity": "RARE",
      "name": "Vengeance Hail",
      "baseType": "Toxic Quiver",
      "itemLevel": 80,
      "quality": null,
      "levelReq": 64,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "24% increased Magnitude of Poison you inflict",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "38% increased Critical Hit Chance for Attacks",
          "kind": "suffix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "Adds 10 to 14 Physical Damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "Adds 3 to 54 Lightning damage to Attacks",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+1 to Level of all Projectile Skills",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "Bow Attacks have +56% Surpassing chance to fire an additional Projectile",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "36% increased Damage with Bow Skills",
          "kind": "prefix",
          "flags": [
            "crafted"
          ]
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Quivers/Basetypes/QuiverToxic.webp",
      "rawText": "Rarity: RARE\nVengeance Hail\nToxic Quiver\nUnique ID: 4b31bd3680466d302efe1c2d3a21d92b5629d9cd4ad83ffb7ae244764915c72f\nCrafted: true\nPrefix: {crafted}{range:0}DamageWithBows5\nPrefix: {desecrated}{range:1,0.545455}AddedLightningDamage8\nPrefix: {range:1,0.4}AddedPhysicalDamage6\nSuffix: {range:0.789}AdditionalArrowChanceQuiver2\nSuffix: {range:0.5}GlobalProjectileSkillGemLevel1\nSuffix: {fractured}{range:1}AttackCriticalStrikeChance6\nItem Level: 80\nLevelReq: 64\nImplicits: 1\n{tags:damage,ailment}{range:0.9}(15-25)% increased Magnitude of Poison you inflict\n{tags:attack,critical}{suffix}{fractured}{range:1}(35-38)% increased Critical Hit Chance for Attacks\n{tags:physical_damage,damage,physical,attack}{prefix}Adds 10 to 14 Physical Damage to Attacks\n{tags:elemental_damage,damage,elemental,lightning,attack}{prefix}{desecrated}Adds 3 to 54 Lightning damage to Attacks\n{suffix}+1 to Level of all Projectile Skills\n{tags:attack}{suffix}{range:0.789474}Bow Attacks have +(41-60)% Surpassing chance to fire an additional Projectile\n{tags:damage}{prefix}{crafted}{range:0}(36-40)% increased Damage with Bow Skills"
    },
    {
      "slot": "Helmet",
      "rarity": "RARE",
      "name": "Hate Salvation",
      "baseType": "Sorcerous Tiara",
      "itemLevel": 81,
      "quality": 27,
      "levelReq": 70,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "540"
        }
      ],
      "implicits": [
        {
          "text": "40% increased Armour, Evasion and Energy Shield",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: +40 to maximum Life",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: +40 to maximum Mana",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "91% increased Energy Shield",
          "kind": "prefix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "+66 to maximum Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "30% increased Energy Shield",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+29 to maximum Life",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+37% to Fire Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+32% to Lightning Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "18% increased Rarity of Items found",
          "kind": "suffix",
          "flags": [
            "crafted"
          ]
        }
      ],
      "runes": [
        "Perfect Iron Rune",
        "Perfect Iron Rune"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Helmets/Basetypes/HelmetInt04.webp",
      "rawText": "Rarity: RARE\nHate Salvation\nSorcerous Tiara\nEnergy Shield: 540\nUnique ID: 737165260bd15da50c75ef20d4dfb51772a49aea018a4dd83d44a87ce9a784d3\nCrafted: true\nPrefix: {desecrated}{range:0.6,0.5}LocalIncreasedEnergyShieldAndLife4\nPrefix: {range:0.417}LocalIncreasedEnergyShield8\nPrefix: {fractured}{range:1}LocalIncreasedEnergyShieldPercent6\nSuffix: {crafted}{range:1}ItemFoundRarityIncrease3\nSuffix: {range:0.25}FireResist7\nSuffix: {range:0.25}LightningResist6\nItem Level: 81\nQuality: 27\nSockets: S S\nRune: Perfect Iron Rune\nRune: Perfect Iron Rune\nLevelReq: 70\nImplicits: 3\n{enchant}{rune}40% increased Armour, Evasion and Energy Shield\n{enchant}{rune}Bonded: +40 to maximum Life\n{enchant}{rune}Bonded: +40 to maximum Mana\n{tags:defences,energy_shield}{prefix}{fractured}{range:1}(80-91)% increased Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.416667}+(61-73) to maximum Energy Shield\n{tags:defences,resource,life,energy_shield}{prefix}{desecrated}{range:0.6}(27-32)% increased Energy Shield\n{tags:defences,resource,life,energy_shield}{prefix}{desecrated}{range:0.5}+(26-32) to maximum Life\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{suffix}{range:0.25}+(36-40)% to Fire Resistance\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{suffix}{range:0.25}+(31-35)% to Lightning Resistance\n{tags:drop}{suffix}{crafted}{range:1}(15-18)% increased Rarity of Items found\nCorrupted"
    },
    {
      "slot": "Body Armour",
      "rarity": "RARE",
      "name": "Ghoul Jack",
      "baseType": "Vile Robe",
      "itemLevel": 79,
      "quality": 20,
      "levelReq": 65,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "1003"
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
          "text": "+32% to Fire Resistance",
          "kind": "suffix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "+81 to maximum Energy Shield",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+22 to maximum Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "107% increased Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "38% increased Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "29.4 Life Regeneration per second",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+33% to Cold Resistance",
          "kind": "suffix",
          "flags": [
            "crafted"
          ]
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
      "rawText": "Rarity: RARE\nGhoul Jack\nVile Robe\nEnergy Shield: 1003\nUnique ID: cda06eabead1a6b5b5940d1406ee02d9b43ec7d74932d64a55bb1af143d16675\nCrafted: true\nPrefix: {desecrated}{range:0}LocalIncreasedEnergyShield10\nPrefix: {range:0.667}LocalIncreasedEnergyShieldPercent8\nPrefix: {range:0.25,1}LocalIncreasedEnergyShieldAndBase5\nSuffix: {crafted}{range:0.5}ColdResist6\nSuffix: {range:0.077}LifeRegeneration10__\nSuffix: {fractured}{range:0.25}FireResist6\nItem Level: 79\nQuality: 20\nSockets: S S S\nRune: Perfect Iron Rune\nRune: Perfect Iron Rune\nRune: Perfect Iron Rune\nLevelReq: 65\nImplicits: 3\n{enchant}{rune}60% increased Armour, Evasion and Energy Shield\n{enchant}{rune}Bonded: +60 to maximum Life\n{enchant}{rune}Bonded: +60 to maximum Mana\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{suffix}{fractured}{range:0.25}+(31-35)% to Fire Resistance\n{tags:defences,energy_shield}{prefix}{desecrated}{range:0}+(81-90) to maximum Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.25}+(21-25) to maximum Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.666667}(101-110)% increased Energy Shield\n{tags:defences,energy_shield}{prefix}{range:1}(33-38)% increased Energy Shield\n{tags:flat_life_regen,resource,life}{suffix}{range:0.076923}(29.1-33) Life Regeneration per second\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{suffix}{crafted}{range:0.5}+(31-35)% to Cold Resistance\nCorrupted"
    },
    {
      "slot": "Gloves",
      "rarity": "UNIQUE",
      "name": "Essentia Sanguis",
      "baseType": "Furtive Wraps",
      "itemLevel": 82,
      "quality": 20,
      "levelReq": 54,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [
        {
          "name": "Evasion",
          "value": "124"
        },
        {
          "name": "Energy Shield",
          "value": "38"
        }
      ],
      "implicits": [
        {
          "text": "8% increased Attack Speed",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 20% reduced Slowing Potency of Debuffs on You",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 15% increased Duration of Damaging Ailments on Enemies",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "20% increased Magnitude of Damaging Ailments you inflict",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "52% increased Evasion and Energy Shield",
          "kind": null,
          "flags": []
        },
        {
          "text": "Adds 1 to 44 Lightning damage to Attacks",
          "kind": null,
          "flags": []
        },
        {
          "text": "+24 to Intelligence",
          "kind": null,
          "flags": []
        },
        {
          "text": "+28% to Lightning Resistance",
          "kind": null,
          "flags": []
        },
        {
          "text": "Life Leech is Converted to Energy Shield Leech",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [
        "Idol of Sirrius",
        "Courtesan Mannan's Rune of Cruelty"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Gloves/Uniques/EssentiaSanguis.webp",
      "rawText": "Rarity: UNIQUE\nEssentia Sanguis\nFurtive Wraps\nEvasion: 124\nEnergy Shield: 38\nUnique ID: 1eb942a6e2e6384a592c8dbe9348ffac26af1875f5214692cede0e3a0bd19747\nItem Level: 82\nQuality: 20\nSockets: S S\nRune: Idol of Sirrius\nRune: Courtesan Mannan's Rune of Cruelty\nLevelReq: 54\nImplicits: 4\n{enchant}{rune}8% increased Attack Speed\n{enchant}{rune}Bonded: 20% reduced Slowing Potency of Debuffs on You\n{enchant}{rune}Bonded: 15% increased Duration of Damaging Ailments on Enemies\n{enchant}{rune}20% increased Magnitude of Damaging Ailments you inflict\n{tags:defences,evasion,energy_shield}{range:0.1}(50-70)% increased Evasion and Energy Shield\n{tags:elemental_damage,damage,elemental,lightning,attack}{range:0.7}Adds 1 to (30-50) Lightning damage to Attacks\n{tags:attribute}{range:0.9}+(15-25) to Intelligence\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{range:0.3}+(25-35)% to Lightning Resistance\n{tags:defences,resource,life,energy_shield}Life Leech is Converted to Energy Shield Leech\nCorrupted"
    },
    {
      "slot": "Boots",
      "rarity": "RARE",
      "name": "Invasion Slippers",
      "baseType": "Sekhema Sandals",
      "itemLevel": 83,
      "quality": 20,
      "levelReq": 80,
      "corrupted": true,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [
        {
          "name": "Energy Shield",
          "value": "301"
        }
      ],
      "implicits": [
        {
          "text": "5% increased Movement Speed",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "10% increased Movement Speed when on Low Life",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        },
        {
          "text": "Bonded: 10% increased Cooldown Recovery Rate",
          "kind": null,
          "flags": [
            "enchant",
            "rune"
          ]
        }
      ],
      "explicits": [
        {
          "text": "+43 to maximum Energy Shield",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "99% increased Energy Shield",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+38% to Fire Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+42% to Cold Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "30% increased Movement Speed",
          "kind": "prefix",
          "flags": [
            "crafted"
          ]
        },
        {
          "text": "Cannot be Frozen",
          "kind": "suffix",
          "flags": [
            "fractured",
            "custom"
          ]
        }
      ],
      "runes": [
        "Farrul's Rune of the Chase",
        "Tecrod's Gaze"
      ],
      "sockets": [
        "S",
        "S"
      ],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Armours/Boots/Basetypes/BootsInt06.webp",
      "rawText": "Rarity: RARE\nInvasion Slippers\nSekhema Sandals\nEnergy Shield: 301\nUnique ID: 4d8ae02bd224afb790dfdbf6c8475b3b7b1b78537ff6901ecb25b494f6fdbe86\nCrafted: true\nPrefix: {crafted}{range:0.5}MovementVelocity5\nPrefix: {desecrated}{range:0.2}LocalIncreasedEnergyShield6\nPrefix: {range:0.875}LocalIncreasedEnergyShieldPercent7_\nSuffix: {range:0.25}ColdResist8\nSuffix: {range:0.5}FireResist7\nSuffix: None\nItem Level: 83\nQuality: 20\nSockets: S S\nRune: Farrul's Rune of the Chase\nRune: Tecrod's Gaze\nLevelReq: 80\nImplicits: 3\n{enchant}{rune}5% increased Movement Speed\n{enchant}{rune}10% increased Movement Speed when on Low Life\n{enchant}{rune}Bonded: 10% increased Cooldown Recovery Rate\n{tags:defences,energy_shield}{prefix}{desecrated}{range:0.2}+(42-47) to maximum Energy Shield\n{tags:defences,energy_shield}{prefix}{range:0.875}(92-100)% increased Energy Shield\n{tags:elemental_resistance,fire_resistance,elemental,fire,resistance}{suffix}{range:0.5}+(36-40)% to Fire Resistance\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{suffix}{range:0.25}+(41-45)% to Cold Resistance\n{tags:speed}{prefix}{crafted}30% increased Movement Speed\n{tags:conquerors_ezomyte_mod,elemental,cold,ailment}{suffix}{fractured}{custom}Cannot be Frozen\nCorrupted"
    },
    {
      "slot": "Amulet",
      "rarity": "RARE",
      "name": "Havoc Beads",
      "baseType": "Absent Amulet",
      "itemLevel": 80,
      "quality": null,
      "levelReq": 50,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "Allocates Zarokh's Gift",
          "kind": null,
          "flags": [
            "enchant"
          ]
        },
        {
          "text": "-1 Prefix Modifier allowed",
          "kind": null,
          "flags": []
        },
        {
          "text": "-1 Suffix Modifier allowed",
          "kind": null,
          "flags": []
        },
        {
          "text": "Grants Skill: Level 18 Rhoa Mount",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "41% increased maximum Energy Shield",
          "kind": "prefix",
          "flags": [
            "fractured"
          ]
        },
        {
          "text": "+46 to Spirit",
          "kind": "prefix",
          "flags": [
            "desecrated"
          ]
        },
        {
          "text": "+3 to Level of all Projectile Skills",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "25.2 Life Regeneration per second",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [
        "Level 18 Rhoa Mount"
      ],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Amulets/Basetypes/AbsentAmulet.webp",
      "rawText": "Rarity: RARE\nHavoc Beads\nAbsent Amulet\nUnique ID: e4ff4bccaf4eb5c35cc473a5213e4a5803bc78fb525aeec52f69044456864286\nCrafted: true\nPrefix: {desecrated}{range:1}IncreasedSpirit4\nPrefix: {fractured}{range:0.4}IncreasedEnergyShieldPercent6\nSuffix: {range:0.5}GlobalProjectileSkillGemLevel3\nSuffix: {range:0.356}LifeRegeneration9\nCatalyst: Carapace\nCatalystQuality: 20\nItem Level: 80\nLevelReq: 50\nImplicits: 4\n{enchant}Allocates Zarokh's Gift\n-1 Prefix Modifier allowed\n-1 Suffix Modifier allowed\nGrants Skill: Level 18 Rhoa Mount\n{tags:defences,energy_shield}{prefix}{fractured}{range:0.4}(39-44)% increased maximum Energy Shield\n{prefix}{desecrated}{range:1}+(43-46) to Spirit\n{suffix}+3 to Level of all Projectile Skills\n{tags:flat_life_regen,resource,life}{suffix}{range:0.355932}(23.1-29) Life Regeneration per second"
    },
    {
      "slot": "Ring 1",
      "rarity": "RARE",
      "name": "Loath Knuckle",
      "baseType": "Topaz Ring",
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
          "text": "+22% to Lightning Resistance",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "Adds 15 to 18 Physical Damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "Adds 2 to 66 Lightning damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "33% increased Chaos Damage",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "+33% to Lightning Resistance",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+14 to Strength and Dexterity",
          "kind": "suffix",
          "flags": [
            "desecrated",
            "custom"
          ]
        },
        {
          "text": "+32% to Cold Resistance",
          "kind": "suffix",
          "flags": [
            "crafted"
          ]
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/TopazRing.webp",
      "rawText": "Rarity: RARE\nLoath Knuckle\nTopaz Ring\nUnique ID: 4e1485e5ac0c1c1b8cdcd91727376a259c496411611e2a73ff2b9cf4b7aa5b6b\nCrafted: true\nPrefix: {range:1,0}AddedPhysicalDamage8\nPrefix: {range:0.8}ChaosDamagePercent5\nPrefix: {range:0.333333,0.545455}AddedLightningDamage9\nSuffix: {crafted}{range:0.25}ColdResist6\nSuffix: {range:0.5}LightningResist6\nSuffix: None\nCatalyst: Esh's\nCatalystQuality: 20\nItem Level: 81\nLevelReq: 60\nImplicits: 1\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{range:0.2}+(20-30)% to Lightning Resistance\n{tags:physical_damage,damage,physical,attack}{prefix}Adds 15 to 18 Physical Damage to Attacks\n{tags:elemental_damage,damage,elemental,lightning,attack}{prefix}Adds 2 to 66 Lightning damage to Attacks\n{tags:chaos_damage,damage,chaos}{prefix}{range:0.8}(29-34)% increased Chaos Damage\n{tags:elemental_resistance,lightning_resistance,elemental,lightning,resistance}{suffix}{range:0.5}+(31-35)% to Lightning Resistance\n{tags:unveiled_mod,ulaman_mod,attribute}{suffix}{desecrated}{custom}{range:0.833333}+(9-15) to Strength and Dexterity\n{tags:cold_resistance,elemental_resistance,elemental,cold,resistance}{suffix}{crafted}{range:0.25}+(31-35)% to Cold Resistance"
    },
    {
      "slot": "Ring 2",
      "rarity": "RARE",
      "name": "Carrion Grip",
      "baseType": "Gold Ring",
      "itemLevel": 82,
      "quality": null,
      "levelReq": 60,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": true,
      "properties": [],
      "implicits": [
        {
          "text": "12% increased Rarity of Items found",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "Adds 12 to 25 Physical Damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "Adds 3 to 67 Lightning damage to Attacks",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "24% increased Chaos Damage",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "17% increased Rarity of Items found",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+18 to Strength",
          "kind": "suffix",
          "flags": []
        },
        {
          "text": "+15% to all Elemental Resistances",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/GoldRing.webp",
      "rawText": "Rarity: RARE\nCarrion Grip\nGold Ring\nUnique ID: c4ecd2f078a280318d22eab3e6c6aef1192e0dda9b661ce8328a572d9e53ca1b\nCrafted: true\nPrefix: {range:0}ChaosDamagePercent4\nPrefix: {range:0.666667,0.636364}AddedLightningDamage9\nPrefix: {range:0.4,0.875}AddedPhysicalDamage8\nSuffix: {range:0.667}ItemFoundRarityIncrease3\nSuffix: {range:0.333}Strength4\nSuffix: {range:0}AllResistances5\nCatalyst: Esh's\nCatalystQuality: 20\nItem Level: 82\nLevelReq: 60\nImplicits: 1\n{tags:drop}{range:0.666667}(6-15)% increased Rarity of Items found\n{tags:physical_damage,damage,physical,attack}{prefix}Adds 12 to 25 Physical Damage to Attacks\n{tags:elemental_damage,damage,elemental,lightning,attack}{prefix}Adds 3 to 67 Lightning damage to Attacks\n{tags:chaos_damage,damage,chaos}{prefix}{range:0}(24-28)% increased Chaos Damage\n{tags:drop}{suffix}{range:0.666667}(15-18)% increased Rarity of Items found\n{tags:attribute}{suffix}{range:0.333333}+(17-20) to Strength\n{tags:cold_resistance,elemental_resistance,fire_resistance,lightning_resistance,elemental,fire,cold,lightning,resistance}{suffix}{range:0}+(15-16)% to all Elemental Resistances"
    },
    {
      "slot": "Belt",
      "rarity": "UNIQUE",
      "name": "Coward's Legacy",
      "baseType": "Mail Belt",
      "itemLevel": 79,
      "quality": null,
      "levelReq": 40,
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
          "text": "11% reduced Flask Charges used",
          "kind": null,
          "flags": []
        },
        {
          "text": "Has 2 Charm Slots",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "5% increased Movement Speed",
          "kind": null,
          "flags": []
        },
        {
          "text": "-10 to Strength",
          "kind": null,
          "flags": []
        },
        {
          "text": "+30 to Dexterity",
          "kind": null,
          "flags": []
        },
        {
          "text": "35% increased Life and Mana Recovery from Flasks",
          "kind": null,
          "flags": []
        },
        {
          "text": "You are Cursed with Despair",
          "kind": null,
          "flags": []
        },
        {
          "text": "You count as on Low Life",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/CowardsLegacy.webp",
      "rawText": "Rarity: UNIQUE\nCoward's Legacy\nMail Belt\nCharm Slots: 2\nUnique ID: 4fc888a43f5ff6619089c54c0955ea3dc30aea98fa0c04d5fc1019ca24f36312\nItem Level: 79\nLevelReq: 40\nImplicits: 2\n{tags:flask}{range:0.2}(10-15)% reduced Flask Charges used\n{tags:charm}Has 2 Charm Slots\n{tags:speed}5% increased Movement Speed\n{tags:attribute}-10 to Strength\n{tags:attribute}{range:1}+(20-30) to Dexterity\n{tags:flask,resource,life,mana}{range:0.5}(30-40)% increased Life and Mana Recovery from Flasks\n{tags:curse}You are Cursed with Despair\nYou count as on Low Life"
    },
    {
      "slot": "Charm 1",
      "rarity": "MAGIC",
      "name": "Analyst's Stone Charm of the Endless",
      "baseType": "Stone Charm",
      "itemLevel": 39,
      "quality": 0,
      "levelReq": 26,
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
          "text": "23% increased Duration",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "44% increased Charges gained",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Basetypes/StoneCharm.webp",
      "rawText": "Rarity: MAGIC\nAnalyst's Stone Charm of the Endless\nUnique ID: 1aa476fe2353067dc8bc9dd641f59c2fd105bae47fb9d9bd60bf0f44ea1afa21\nCrafted: true\nPrefix: {range:0.5}CharmIncreasedDuration2\nSuffix: {range:0.714}FlaskChargesAddedIncreasePercent3_\nItem Level: 39\nQuality: 0\nLevelReq: 26\nImplicits: 1\nUsed when you become Stunned\n{tags:charm}{prefix}{range:0.5}(21-25)% increased Duration\n{tags:flask}{suffix}{range:0.714286}(39-46)% increased Charges gained"
    },
    {
      "slot": "Charm 2",
      "rarity": "UNIQUE",
      "name": "The Fall of the Axe",
      "baseType": "Silver Charm",
      "itemLevel": 80,
      "quality": 0,
      "levelReq": 10,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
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
          "text": "Grants Onslaught during effect",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Uniques/SilverUniqueCharm.webp",
      "rawText": "Rarity: UNIQUE\nThe Fall of the Axe\nSilver Charm\nUnique ID: c37721e9caa6f68d320cb019daf817c6a6928455f02d08509fc49820105259b3\nItem Level: 80\nQuality: 0\nLevelReq: 10\nImplicits: 1\nUsed when you are affected by a Slow\n{tags:charm}Grants Onslaught during effect"
    },
    {
      "slot": "Charm 3",
      "rarity": "UNIQUE",
      "name": "Rite of Passage",
      "baseType": "Golden Charm",
      "itemLevel": 81,
      "quality": 0,
      "levelReq": 50,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [
        {
          "text": "Used when you kill a Rare or Unique enemy",
          "kind": null,
          "flags": []
        }
      ],
      "explicits": [
        {
          "text": "Possessed by Spirit Of The Cat for 18 seconds on use",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Charms/Uniques/GoldenUniqueCharm.webp",
      "rawText": "Rarity: UNIQUE\nRite of Passage\nGolden Charm\nUnique ID: 1005a85996d171ad52b912a328ea74ae3af4ad00e886722f5b9a07c9c8946795\nItem Level: 81\nQuality: 0\nLevelReq: 50\nImplicits: 1\nUsed when you kill a Rare or Unique enemy\n{tags:charm}{range:0.8}Possessed by Spirit Of The Cat for (10-20) seconds on use"
    },
    {
      "slot": "Flask 1",
      "rarity": "MAGIC",
      "name": "Compact Ultimate Life Flask of the Medic",
      "baseType": "Ultimate Life Flask",
      "itemLevel": 65,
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
          "text": "50% increased Amount Recovered",
          "kind": "prefix",
          "flags": []
        },
        {
          "text": "24% Chance to gain a charge when you kill an enemy",
          "kind": "suffix",
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Flasks/Basetypes/FlaskLife09.webp",
      "rawText": "Rarity: MAGIC\nCompact Ultimate Life Flask of the Medic\nUnique ID: da51e99dfa0fb76276d596e2f520628e7bc811de3e1f505691bfbd7acbc99628\nCrafted: true\nPrefix: {range:1}FlaskIncreasedRecoveryAmount2_\nSuffix: {range:0.75}FlaskChanceRechargeOnKill1\nItem Level: 65\nQuality: 20\nLevelReq: 60\nImplicits: 0\n{tags:flask}{prefix}{range:1}(46-50)% increased Amount Recovered\n{tags:flask}{suffix}{range:0.75}(21-25)% Chance to gain a charge when you kill an enemy"
    },
    {
      "slot": "Flask 2",
      "rarity": "UNIQUE",
      "name": "Lavianga's Spirits",
      "baseType": "Gargantuan Mana Flask",
      "itemLevel": 80,
      "quality": 20,
      "levelReq": 49,
      "corrupted": false,
      "twiceCorrupted": false,
      "mirrored": false,
      "crafted": false,
      "properties": [],
      "implicits": [],
      "explicits": [
        {
          "text": "This Flask cannot be Used but applies its Effect constantly",
          "kind": null,
          "flags": []
        },
        {
          "text": "70% reduced Amount Recovered",
          "kind": null,
          "flags": []
        }
      ],
      "runes": [],
      "sockets": [],
      "grantsSkills": [],
      "iconUrl": "https://cdn.poe2db.tw/image/Art/2DItems/Flasks/Uniques/LaviangasSpirit.webp",
      "rawText": "Rarity: UNIQUE\nLavianga's Spirits\nGargantuan Mana Flask\nUnique ID: b53ca9cd2951fa1123a23311e6180b9779009f1f84b95dc1c810cd8096a21c1b\nItem Level: 80\nQuality: 20\nLevelReq: 49\nImplicits: 0\n{tags:flask}This Flask cannot be Used but applies its Effect constantly\n{tags:flask}{range:0}(70-80)% reduced Amount Recovered"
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
      "label": "Into the Breach",
      "enabled": true,
      "isMain": false,
      "source": "Tree:50098",
      "slot": null,
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Into the Breach",
          "gemId": "Metadata/Items/Gem/SkillGemAscendancyIntoTheBreach",
          "skillId": "IntoTheBreachPlayer",
          "variantId": "IntoTheBreach",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/monkbreachwalk.webp"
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
          "name": "Abundant Remnants II",
          "gemId": "Metadata/Items/Gems/SupportGemAdditionalRemnantTwo",
          "skillId": "SupportAdditionalRemnantTwoPlayer",
          "variantId": "AdditionalRemnantTwoSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/additionalremnantsupport.webp"
        }
      ]
    },
    {
      "index": 2,
      "label": "Rhoa Mount",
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
          "name": "Rhoa Mount",
          "gemId": "Metadata/Items/Gems/SkillGemRhoaMount",
          "skillId": "RhoaMountPlayer",
          "variantId": "RhoaMount",
          "level": 18,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/rhoamountskillicon.webp"
        },
        {
          "name": "Hulking Minions",
          "gemId": "Metadata/Items/Gem/SupportGemEnormity",
          "skillId": "SupportHulkingMinionsPlayer",
          "variantId": "HulkingMinionsSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/enormitysupport.webp"
        },
        {
          "name": "Meat Shield II",
          "gemId": "Metadata/Items/Gems/SupportGemMeatShieldTwo",
          "skillId": "SupportMeatShieldPlayerTwo",
          "variantId": "MeatShieldSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/meatshield.webp"
        },
        {
          "name": "Loyalty",
          "gemId": "Metadata/Items/Gem/SupportGemLoyalty",
          "skillId": "SupportLoyaltyPlayer",
          "variantId": "LoyaltySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/trustycompanionsupport.webp"
        },
        {
          "name": "Minion Mastery",
          "gemId": "Metadata/Items/Gems/SupportGemMinionMastery",
          "skillId": "SupportMinionMasteryPlayer",
          "variantId": "MinionMasterySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/physicalmasterysupport.webp"
        },
        {
          "name": "Elemental Army",
          "gemId": "Metadata/Items/Gems/SupportGemElementalArmy",
          "skillId": "SupportElementalArmyPlayer",
          "variantId": "ElementalArmySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/elementalarmysupport.webp"
        }
      ]
    },
    {
      "index": 3,
      "label": "Herald of Plague",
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
          "name": "Herald of Plague",
          "gemId": "Metadata/Items/Gem/SkillGemHeraldOfPlague",
          "skillId": "HeraldOfPlaguePlayer",
          "variantId": "HeraldOfPlague",
          "level": 19,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/heraldofagonyskill.webp"
        },
        {
          "name": "Direstrike I",
          "gemId": "Metadata/Items/Gem/SupportGemDireStrike",
          "skillId": "SupportDirestrikePlayer",
          "variantId": "DirestrikeSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/direstrikesupport.webp"
        },
        {
          "name": "Chaos Mastery",
          "gemId": "Metadata/Items/Gems/SupportGemChaosMastery",
          "skillId": "SupportChaosMasteryPlayer",
          "variantId": "ChaosMasterySupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/chaosmasterysupport.webp"
        }
      ]
    },
    {
      "index": 4,
      "label": "Gas Arrow",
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
          "name": "Gas Arrow",
          "gemId": "Metadata/Items/Gem/SkillGemGasArrow",
          "skillId": "GasArrowPlayer",
          "variantId": "GasArrow",
          "level": 20,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/rangergascloudskill.webp"
        },
        {
          "name": "Deadly Poison II",
          "gemId": "Metadata/Items/Gems/SupportGemDeadlyPoisonTwo",
          "skillId": "SupportDeadlyPoisonPlayerTwo",
          "variantId": "DeadlyPoisonSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/deadlypoisonsupport.webp"
        },
        {
          "name": "Persistent Ground II",
          "gemId": "Metadata/Items/Gem/SupportGemDomainTwo",
          "skillId": "SupportPersistentGroundPlayerTwo",
          "variantId": "PersistentGroundSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/domainsupport.webp"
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
          "name": "Encroaching Ground",
          "gemId": "Metadata/Items/Gem/SupportGemSuffuse",
          "skillId": "SupportEncroachingGroundPlayer",
          "variantId": "EncroachingGroundSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/expandinggroundsupport.webp"
        },
        {
          "name": "Prolonged Duration II",
          "gemId": "Metadata/Items/Gems/SupportGemPersistenceTwo",
          "skillId": "ProlongedDurationSupportPlayerTwo",
          "variantId": "ProlongedDurationSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/moredurationsupport.webp"
        }
      ]
    },
    {
      "index": 5,
      "label": "Toxic Growth",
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
          "name": "Toxic Growth",
          "gemId": "Metadata/Items/Gem/SkillGemToxicGrowth",
          "skillId": "ToxicGrowthPlayer",
          "variantId": "ToxicGrowth",
          "level": 20,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/rangerpoisonbloomskill.webp"
        },
        {
          "name": "Deadly Poison II",
          "gemId": "Metadata/Items/Gems/SupportGemDeadlyPoisonTwo",
          "skillId": "SupportDeadlyPoisonPlayerTwo",
          "variantId": "DeadlyPoisonSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/deadlypoisonsupport.webp"
        },
        {
          "name": "Swift Affliction II",
          "gemId": "Metadata/Items/Gem/SupportGemSwiftAfflictionTwo",
          "skillId": "SupportSwiftAfflictionPlayerTwo",
          "variantId": "SwiftAfflictionSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/swiftafflictionsupport.webp"
        },
        {
          "name": "Concentrated Area",
          "gemId": "Metadata/Items/Gems/SupportGemConcentratedEffect",
          "skillId": "SupportConcentratedAreaPlayer",
          "variantId": "ConcentratedAreaSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/concentratedeffectsupport.webp"
        },
        {
          "name": "Execute III",
          "gemId": "Metadata/Items/Gems/SupportGemExecuteThree",
          "skillId": "SupportExecutePlayerThree",
          "variantId": "ExecuteSupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/executesupport.webp"
        },
        {
          "name": "Long Fuse II",
          "gemId": "Metadata/Items/Gem/SupportGemLongFuseTwo",
          "skillId": "SupportLongFusePlayerTwo",
          "variantId": "LongFuseSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/longfusesupport.webp"
        }
      ]
    },
    {
      "index": 6,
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
          "level": 18,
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
          "level": 18,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/4K/temporalchains.webp"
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
          "name": "Direstrike II",
          "gemId": "Metadata/Items/Gem/SupportGemDireStrikeTwo",
          "skillId": "SupportDirestrikePlayerTwo",
          "variantId": "DirestrikeSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/direstrikesupport.webp"
        }
      ]
    },
    {
      "index": 7,
      "label": "Poisonburst Arrow",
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
          "name": "Poisonburst Arrow",
          "gemId": "Metadata/Items/Gem/SkillGemPoisonBurstArrow",
          "skillId": "PoisonBurstArrowPlayer",
          "variantId": "PoisonBurstArrow",
          "level": 20,
          "quality": 20,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/rangerpoisonburstarrow.webp"
        },
        {
          "name": "Deadly Poison II",
          "gemId": "Metadata/Items/Gems/SupportGemDeadlyPoisonTwo",
          "skillId": "SupportDeadlyPoisonPlayerTwo",
          "variantId": "DeadlyPoisonSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/deadlypoisonsupport.webp"
        },
        {
          "name": "Swift Affliction II",
          "gemId": "Metadata/Items/Gem/SupportGemSwiftAfflictionTwo",
          "skillId": "SupportSwiftAfflictionPlayerTwo",
          "variantId": "SwiftAfflictionSupportTwo",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/swiftafflictionsupport.webp"
        },
        {
          "name": "Fork",
          "gemId": "Metadata/Items/Gems/SupportGemFork",
          "skillId": "SupportForkPlayer",
          "variantId": "ForkSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/forksupport.webp"
        },
        {
          "name": "Execute III",
          "gemId": "Metadata/Items/Gems/SupportGemExecuteThree",
          "skillId": "SupportExecutePlayerThree",
          "variantId": "ExecuteSupportThree",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/executesupport.webp"
        },
        {
          "name": "Tacati's Ire",
          "gemId": "Metadata/Items/Gem/SupportGemTacatisIre",
          "skillId": "SupportTacatisIrePlayer",
          "variantId": "TacatisIreSupport",
          "level": 1,
          "quality": 0,
          "enabled": true,
          "isSupport": true,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/blankgreensupport.webp"
        }
      ]
    },
    {
      "index": 8,
      "label": "Rhoa Mount",
      "enabled": true,
      "isMain": false,
      "source": "Item:12:Havoc Beads, Absent Amulet",
      "slot": "Amulet",
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Rhoa Mount",
          "gemId": "Metadata/Items/Gems/SkillGemRhoaMount",
          "skillId": "RhoaMountPlayer",
          "variantId": "RhoaMount",
          "level": 18,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/rhoamountskillicon.webp"
        }
      ]
    },
    {
      "index": 9,
      "label": "Bow Shot",
      "enabled": true,
      "isMain": false,
      "source": "Default Attack",
      "slot": "Weapon 1",
      "weaponSets": [
        1,
        2
      ],
      "gems": [
        {
          "name": "Bow Shot",
          "gemId": "Metadata/Items/Gem/SkillGemPlayerDefaultBow",
          "skillId": "MeleeBowPlayer",
          "variantId": "PlayerDefaultBow",
          "level": 20,
          "quality": 0,
          "enabled": true,
          "isSupport": false,
          "iconUrl": "https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/bowdefaultskill.webp"
        }
      ]
    }
  ],
  "passives": {
    "allocatedNodeIds": [
      74,
      116,
      517,
      1347,
      1420,
      1506,
      2091,
      2254,
      2408,
      2500,
      3215,
      4059,
      4157,
      4534,
      6030,
      6715,
      6792,
      7054,
      7855,
      8569,
      9050,
      9642,
      9654,
      10364,
      10382,
      11604,
      11672,
      11771,
      12078,
      12253,
      12890,
      13367,
      13419,
      14262,
      14267,
      14354,
      14666,
      14958,
      15438,
      15671,
      15975,
      15986,
      17088,
      17386,
      17548,
      17854,
      18744,
      20024,
      21336,
      21713,
      22820,
      23221,
      23374,
      23608,
      24401,
      24475,
      24958,
      25557,
      25781,
      25971,
      26107,
      27910,
      28976,
      29408,
      29458,
      30762,
      31888,
      31918,
      31950,
      32183,
      32671,
      33245,
      33463,
      33989,
      34168,
      34300,
      34570,
      35696,
      36130,
      36788,
      36931,
      37250,
      37593,
      37691,
      38628,
      38676,
      38969,
      39037,
      39567,
      40024,
      40783,
      41017,
      41029,
      41372,
      41877,
      42118,
      42302,
      42750,
      42857,
      44223,
      44683,
      45304,
      45331,
      46034,
      46213,
      47009,
      47177,
      47560,
      48030,
      48198,
      48343,
      48736,
      49123,
      49220,
      49308,
      49996,
      50098,
      50635,
      52361,
      52395,
      52660,
      53595,
      53771,
      53938,
      54425,
      55088,
      55275,
      55625,
      56045,
      56349,
      56453,
      58329,
      59759,
      60323,
      60324,
      61119,
      61196,
      61403,
      61559,
      61741,
      61963,
      62230,
      62436,
      62984,
      63009,
      63074,
      63431,
      63759,
      64325,
      64768
    ],
    "classStartNodeId": 44683,
    "ascendStartNodeId": 74,
    "attributeOverride": {
      "strNodes": [
        12253,
        32183,
        49996
      ],
      "dexNodes": [
        4059,
        8569,
        10382,
        11604,
        11672,
        17088,
        24958,
        25557,
        31950,
        33463,
        39037,
        41029,
        41877,
        46034,
        47177,
        48736,
        56045,
        58329,
        61196,
        61403
      ],
      "intNodes": [
        2408,
        12890,
        14262,
        14267,
        15671,
        35696,
        40783,
        41017,
        42118
      ]
    },
    "variantOverrides": [
      {
        "nodeId": 7855,
        "effectId": 28411,
        "name": "Strength Tattoo of Ngamahu",
        "stats": [
          "+5 to Strength"
        ]
      },
      {
        "nodeId": 22820,
        "effectId": 59392,
        "name": "Kabala Clan Relic",
        "stats": [
          "+1 Charm Slot",
          "30% increased Charm Charges gained"
        ]
      },
      {
        "nodeId": 30762,
        "effectId": 27836,
        "name": "Dexterity Tattoo of Tawhoa",
        "stats": [
          "+5 to Dexterity"
        ]
      },
      {
        "nodeId": 52395,
        "effectId": 664,
        "name": "Choice of Power",
        "stats": [
          "Remnants you create have 50% increased effect",
          "Remnants can be collected from 50% further away",
          "All Flames of Chayula that you manifest are Purple"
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
        "effectId": 29191,
        "name": "Intelligence Tattoo of Tasalio",
        "stats": [
          "+5 to Intelligence"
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
        "effectId": 57480,
        "name": "Goddess of Justice",
        "stats": [
          "30% increased Mana Recovery from Flasks"
        ]
      }
    ],
    "jewelSockets": [
      {
        "nodeId": 11184,
        "itemId": 1
      },
      {
        "nodeId": 15438,
        "itemId": 4
      },
      {
        "nodeId": 32671,
        "itemId": 2
      },
      {
        "nodeId": 33989,
        "itemId": 3
      },
      {
        "nodeId": 36130,
        "itemId": 5
      }
    ],
    "weaponSetNodes": [],
    "summary": {
      "keystones": [
        {
          "id": 56349,
          "name": "Chaos Inoculation",
          "stats": [
            "Maximum Life is 1",
            "Immune to Chaos Damage and Bleeding"
          ]
        }
      ],
      "ascendancyNotables": [
        {
          "id": 25781,
          "name": "Sap of Nightmares",
          "stats": [
            "Leech recovers based on Chaos Damage as well as Physical Damage"
          ],
          "ascendancyName": "Acolyte of Chayula"
        },
        {
          "id": 50098,
          "name": "Waking Dream",
          "stats": [
            "Grants Skill: Into the Breach"
          ],
          "ascendancyName": "Acolyte of Chayula"
        },
        {
          "id": 52395,
          "name": "Lucid Dreaming",
          "stats": [
            "Remnants you create have 50% increased effect",
            "Remnants can be collected from 50% further away",
            "All Flames of Chayula that you manifest are Purple"
          ],
          "ascendancyName": "Acolyte of Chayula"
        },
        {
          "id": 59759,
          "name": "Chayula's Gift",
          "stats": [
            "+10% to Maximum Chaos Resistance",
            "20% of Physical Damage taken as Chaos Damage",
            "Chaos Resistance is doubled"
          ],
          "ascendancyName": "Acolyte of Chayula"
        }
      ],
      "notables": [
        {
          "id": 116,
          "name": "Insightfulness",
          "stats": [
            "18% increased maximum Energy Shield",
            "12% increased Mana Regeneration Rate",
            "6% increased Intelligence"
          ]
        },
        {
          "id": 1420,
          "name": "Dizzying Sweep",
          "stats": [
            "20% increased Attack Area Damage",
            "10% increased Area of Effect for Attacks"
          ]
        },
        {
          "id": 1506,
          "name": "Remnant Attraction",
          "stats": [
            "10% chance to create an additional Remnant",
            "Remnants can be collected from 50% further away"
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
          "id": 3215,
          "name": "Melding",
          "stats": [
            "40% increased maximum Energy Shield",
            "10% reduced maximum Mana"
          ]
        },
        {
          "id": 4534,
          "name": "Piercing Shot",
          "stats": [
            "+50% Surpassing chance to Pierce a target"
          ]
        },
        {
          "id": 9642,
          "name": "Dampening Shield",
          "stats": [
            "28% increased maximum Energy Shield",
            "Add 12% of maximum Energy Shield to your Stun Threshold",
            "Add 12% of maximum Energy Shield to your Ailment Threshold"
          ]
        },
        {
          "id": 15986,
          "name": "Building Toxins",
          "stats": [
            "20% reduced Poison Duration",
            "Targets can be affected by +1 of your Poisons at the same time"
          ]
        },
        {
          "id": 17548,
          "name": "Moment of Truth",
          "stats": [
            "40% increased Critical Damage Bonus if you haven't dealt a Critical Hit Recently"
          ]
        },
        {
          "id": 17854,
          "name": "Escape Velocity",
          "stats": [
            "3% increased Movement Speed",
            "30% increased Evasion Rating"
          ]
        },
        {
          "id": 23221,
          "name": "Trick Shot",
          "stats": [
            "Projectiles have 15% chance to Chain an additional time from terrain"
          ]
        },
        {
          "id": 25971,
          "name": "Tenfold Attacks",
          "stats": [
            "4% increased Attack Speed",
            "6% increased Attack Speed if you've been Hit Recently",
            "+10 to Strength"
          ]
        },
        {
          "id": 26107,
          "name": "Kite Runner",
          "stats": [
            "3% increased Movement Speed",
            "15% increased Projectile Speed",
            "15% increased Projectile Damage"
          ]
        },
        {
          "id": 34168,
          "name": "Crashing Wave",
          "stats": [
            "35% increased Damage if you've dealt a Critical Hit in the past 8 seconds"
          ]
        },
        {
          "id": 34300,
          "name": "Conservative Casting",
          "stats": [
            "20% increased Mana Regeneration Rate",
            "15% increased Mana Cost Efficiency"
          ]
        },
        {
          "id": 36931,
          "name": "Concussive Attack",
          "stats": [
            "15% increased Stun Buildup",
            "25% increased Attack Damage"
          ]
        },
        {
          "id": 38628,
          "name": "Escalating Toxins",
          "stats": [
            "10% increased Poison Duration for each Poison you have inflicted Recently, up to a maximum of 100%"
          ]
        },
        {
          "id": 38969,
          "name": "Finesse",
          "stats": [
            "10% increased Accuracy Rating",
            "Gain Accuracy Rating equal to your Intelligence"
          ]
        },
        {
          "id": 39567,
          "name": "Ingenuity",
          "stats": [
            "+25 to Intelligence"
          ]
        },
        {
          "id": 42302,
          "name": "Split Shot",
          "stats": [
            "Projectiles have 75% chance for an additional Projectile when Forking"
          ]
        },
        {
          "id": 47560,
          "name": "Multi Shot",
          "stats": [
            "+24% Surpassing chance to fire an additional Projectile"
          ]
        },
        {
          "id": 48198,
          "name": "Step Like Mist",
          "stats": [
            "4% increased Movement Speed",
            "15% increased Mana Regeneration Rate",
            "+5 to Dexterity and Intelligence"
          ]
        },
        {
          "id": 49220,
          "name": "Flow Like Water",
          "stats": [
            "8% increased Skill Speed",
            "+5 to Dexterity and Intelligence"
          ]
        },
        {
          "id": 54425,
          "name": "Celestial Concoction",
          "stats": [
            "Increases and Reductions to Mana Regeneration Rate also",
            "apply to amount of Mana Recovered by Flasks"
          ]
        },
        {
          "id": 56453,
          "name": "Killer Instinct",
          "stats": [
            "40% increased Attack Damage while on Full Life",
            "60% increased Attack Damage while on Low Life"
          ]
        },
        {
          "id": 61741,
          "name": "Lasting Toxins",
          "stats": [
            "10% increased Skill Effect Duration",
            "40% increased Poison Duration"
          ]
        },
        {
          "id": 62230,
          "name": "Patient Barrier",
          "stats": [
            "50% increased maximum Energy Shield",
            "20% slower start of Energy Shield Recharge"
          ]
        },
        {
          "id": 62984,
          "name": "Mindful Awareness",
          "stats": [
            "24% increased Evasion Rating",
            "24% increased maximum Energy Shield"
          ]
        },
        {
          "id": 63074,
          "name": "Dark Entries",
          "stats": [
            "+1 to Level of all Chaos Skills"
          ]
        },
        {
          "id": 63431,
          "name": "Leeching Toxins",
          "stats": [
            "30% increased Magnitude of Poison you inflict",
            "Recover 3% of maximum Life on Killing a Poisoned Enemy"
          ]
        },
        {
          "id": 63759,
          "name": "Stacking Toxins",
          "stats": [
            "Targets can be affected by +1 of your Poisons at the same time",
            "20% reduced Magnitude of Poison you inflict"
          ]
        }
      ],
      "jewelSockets": [
        {
          "id": 15438,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 32671,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 33989,
          "name": "Jewel Socket",
          "stats": []
        },
        {
          "id": 36130,
          "name": "Jewel Socket",
          "stats": []
        }
      ]
    }
  }
};
