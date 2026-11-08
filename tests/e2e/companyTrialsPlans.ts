import type { OriginalTrialPlan } from "../helpers/originalTrialPlanner";
// Legal controller inputs from the shipped seed, without state injection or seed selection.
export const companyTrialsPlans: readonly OriginalTrialPlan[] = [
  {
    "stageIndex": 0,
    "orders": [
      {
        "unitId": "cleric",
        "to": {
          "x": 3,
          "y": 4
        },
        "action": {
          "type": "staff",
          "itemId": "cleric-heal",
          "targetId": "knight"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 0,
          "y": 6
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 3,
          "y": 3
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 5,
          "y": 3
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 5,
          "y": 4
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 4,
          "y": 2
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 5,
          "y": 6
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 5,
          "y": 2
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "armor"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 6,
          "y": 1
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "boss"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 6,
          "y": 2
        },
        "action": {
          "type": "attack",
          "itemId": "archer-iron-bow",
          "targetId": "boss"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 5,
          "y": 1
        },
        "action": {
          "type": "staff",
          "itemId": "cleric-heal",
          "targetId": "cavalier"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 6,
          "y": 3
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 7,
          "y": 1
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 6,
          "y": 1
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "boss"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 6,
          "y": 2
        },
        "action": {
          "type": "attack",
          "itemId": "archer-iron-bow",
          "targetId": "boss"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 7,
          "y": 2
        },
        "action": {
          "type": "staff",
          "itemId": "cleric-heal",
          "targetId": "knight"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 5,
          "y": 1
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 7,
          "y": 0
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "boss"
        }
      }
    ]
  },
  {
    "stageIndex": 1,
    "orders": [
      {
        "unitId": "cleric",
        "to": {
          "x": 1,
          "y": 4
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 2,
          "y": 3
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 5,
          "y": 5
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 4,
          "y": 4
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 6,
          "y": 5
        },
        "action": {
          "type": "attack",
          "itemId": "archer-iron-bow",
          "targetId": "armor"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 4,
          "y": 5
        },
        "action": {
          "type": "staff",
          "itemId": "cleric-heal",
          "targetId": "cavalier"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 4,
          "y": 0
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 6,
          "y": 4
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "armor"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 6,
          "y": 2
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "boss"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 6,
          "y": 3
        },
        "action": {
          "type": "attack",
          "itemId": "archer-iron-bow",
          "targetId": "boss"
        }
      }
    ]
  },
  {
    "stageIndex": 2,
    "orders": [
      {
        "unitId": "cleric",
        "to": {
          "x": 2,
          "y": 5
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 1,
          "y": 5
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 4,
          "y": 4
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 5,
          "y": 5
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "bandit"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 7,
          "y": 6
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 5,
          "y": 4
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 3,
          "y": 3
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 7,
          "y": 4
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "armor"
        }
      },
      {
        "unitId": "cavalier",
        "to": {
          "x": 7,
          "y": 1
        },
        "action": {
          "type": "attack",
          "itemId": "cavalier-iron-sword",
          "targetId": "boss"
        }
      },
      {
        "unitId": "archer",
        "to": {
          "x": 7,
          "y": 2
        },
        "action": {
          "type": "attack",
          "itemId": "archer-iron-bow",
          "targetId": "boss"
        }
      },
      {
        "unitId": "cleric",
        "to": {
          "x": 6,
          "y": 1
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "lord",
        "to": {
          "x": 5,
          "y": 0
        },
        "action": {
          "type": "wait"
        }
      },
      {
        "unitId": "knight",
        "to": {
          "x": 8,
          "y": 0
        },
        "action": {
          "type": "attack",
          "itemId": "knight-armorslayer",
          "targetId": "boss"
        }
      }
    ]
  }
];
