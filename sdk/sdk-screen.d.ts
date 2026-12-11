import { z } from "zod";
declare const accessibilityOptionsSchema: z.ZodObject<{
  colorblindMode: z.ZodEnum<{
    none: "none";
    protanopia: "protanopia";
    deuteranopia: "deuteranopia";
    tritanopia: "tritanopia";
  }>;
  textSize: z.ZodEnum<{
    normal: "normal";
    large: "large";
    "x-large": "x-large";
  }>;
  slowMode: z.ZodBoolean;
  soundCaptions: z.ZodBoolean;
  noFlashing: z.ZodBoolean;
  noVibration: z.ZodBoolean;
  gestureButtons: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
type AccessibilityOptions = z.infer<typeof accessibilityOptionsSchema>;
declare const publicPlayerSchema: z.ZodObject<{
  playerId: z.ZodString;
  nickname: z.ZodString;
  avatar: z.ZodObject<{
    type: z.ZodLiteral<"preset">;
    id: z.ZodString;
  }, z.core.$strip>;
  color: z.ZodInt;
  shape: z.ZodInt;
  status: z.ZodEnum<{
    connected: "connected";
    disconnected: "disconnected";
  }>;
  simulated: z.ZodBoolean;
}, z.core.$strip>;
type PublicPlayer = z.infer<typeof publicPlayerSchema>;
declare const componentStateSchema: z.ZodEnum<{
  normal: "normal";
  disabled: "disabled";
  highlighted: "highlighted";
}>;
type ComponentState = z.infer<typeof componentStateSchema>;
declare const layoutSchema: z.ZodObject<{
  id: z.ZodString;
  components: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"button">;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"dpad">;
    axes: z.ZodDefault<z.ZodEnum<{
      horizontal: "horizontal";
      vertical: "vertical";
      both: "both";
    }>>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"joystick">;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"touchpad">;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"text">;
    maxLength: z.ZodDefault<z.ZodInt>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"choice">;
    choices: z.ZodArray<z.ZodObject<{
      id: z.ZodString;
      label: z.ZodObject<{
        fr: z.ZodString;
        en: z.ZodString;
      }, z.core.$strip>;
    }, z.core.$strict>>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"drawing">;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"tilt">;
    axes: z.ZodDefault<z.ZodEnum<{
      horizontal: "horizontal";
      vertical: "vertical";
      both: "both";
    }>>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"label">;
    text: z.ZodOptional<z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"status">;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"cards">;
    spread: z.ZodDefault<z.ZodEnum<{
      single: "single";
      hand: "hand";
    }>>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"avatar">;
    player: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    label: z.ZodObject<{
      fr: z.ZodString;
      en: z.ZodString;
    }, z.core.$strip>;
    accent: z.ZodOptional<z.ZodInt>;
    state: z.ZodOptional<z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>>;
  }, z.core.$strict>], "kind">>;
  portrait: z.ZodOptional<z.ZodObject<{
    columns: z.ZodInt;
    rows: z.ZodInt;
    positions: z.ZodRecord<z.ZodString, z.ZodObject<{
      x: z.ZodInt;
      y: z.ZodInt;
      w: z.ZodDefault<z.ZodInt>;
      h: z.ZodDefault<z.ZodInt>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
  landscape: z.ZodOptional<z.ZodObject<{
    columns: z.ZodInt;
    rows: z.ZodInt;
    positions: z.ZodRecord<z.ZodString, z.ZodObject<{
      x: z.ZodInt;
      y: z.ZodInt;
      w: z.ZodDefault<z.ZodInt>;
      h: z.ZodDefault<z.ZodInt>;
    }, z.core.$strict>>;
  }, z.core.$strict>>;
}, z.core.$strict>;
type Layout = z.infer<typeof layoutSchema>;
declare const errorCodeSchema: z.ZodEnum<{
  "protocol-version": "protocol-version";
  "invalid-message": "invalid-message";
  "unknown-type": "unknown-type";
  "invalid-payload": "invalid-payload";
  "rate-limited": "rate-limited";
  unauthorized: "unauthorized";
  forbidden: "forbidden";
  "room-not-found": "room-not-found";
  "room-full": "room-full";
  "invalid-state": "invalid-state";
  "nickname-rejected": "nickname-rejected";
  timeout: "timeout";
  internal: "internal";
}>;
type ErrorCode = z.infer<typeof errorCodeSchema>;
export declare const SDK_VERSION = "0.1.0";
declare const gameStateSchema: z.ZodObject<{
  players: z.ZodArray<z.ZodObject<{
    playerId: z.ZodString;
    nickname: z.ZodString;
    avatar: z.ZodObject<{
      type: z.ZodLiteral<"preset">;
      id: z.ZodString;
    }, z.core.$strip>;
    color: z.ZodInt;
    shape: z.ZodInt;
    status: z.ZodEnum<{
      connected: "connected";
      disconnected: "disconnected";
    }>;
    simulated: z.ZodBoolean;
  }, z.core.$strip>>;
  hostPlayerId: z.ZodNullable<z.ZodString>;
  locale: z.ZodEnum<{
    fr: "fr";
    en: "en";
  }>;
  accessibility: z.ZodObject<{
    room: z.ZodObject<{
      colorblindMode: z.ZodEnum<{
        none: "none";
        protanopia: "protanopia";
        deuteranopia: "deuteranopia";
        tritanopia: "tritanopia";
      }>;
      textSize: z.ZodEnum<{
        normal: "normal";
        large: "large";
        "x-large": "x-large";
      }>;
      slowMode: z.ZodBoolean;
      soundCaptions: z.ZodBoolean;
      noFlashing: z.ZodBoolean;
      noVibration: z.ZodBoolean;
      gestureButtons: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    players: z.ZodRecord<z.ZodString, z.ZodObject<{
      colorblindMode: z.ZodEnum<{
        none: "none";
        protanopia: "protanopia";
        deuteranopia: "deuteranopia";
        tritanopia: "tritanopia";
      }>;
      textSize: z.ZodEnum<{
        normal: "normal";
        large: "large";
        "x-large": "x-large";
      }>;
      slowMode: z.ZodBoolean;
      soundCaptions: z.ZodBoolean;
      noFlashing: z.ZodBoolean;
      noVibration: z.ZodBoolean;
      gestureButtons: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>>;
  }, z.core.$strip>;
  assetsUrl: z.ZodString;
}, z.core.$strip>;
type GameState = z.infer<typeof gameStateSchema>;
declare const gameEvents: {
  readonly 'sdk:pong': z.ZodObject<{}, z.core.$strip>;
  readonly 'sdk:log': z.ZodObject<{
    level: z.ZodEnum<{
      error: "error";
      info: "info";
      warn: "warn";
    }>;
    message: z.ZodString;
  }, z.core.$strip>;
  readonly 'match:ready': z.ZodObject<{}, z.core.$strip>;
  readonly 'player:private': z.ZodObject<{
    playerId: z.ZodString;
    component: z.ZodString;
    value: z.ZodUnknown;
  }, z.core.$strip>;
  readonly 'player:haptics': z.ZodObject<{
    playerId: z.ZodString;
    pattern: z.ZodArray<z.ZodInt>;
  }, z.core.$strip>;
  readonly 'turn:set': z.ZodObject<{
    playerId: z.ZodString;
  }, z.core.$strip>;
  readonly 'match:pause': z.ZodObject<{}, z.core.$strip>;
  readonly 'match:resume': z.ZodObject<{}, z.core.$strip>;
  readonly 'match:crashed': z.ZodObject<{
    reason: z.ZodString;
  }, z.core.$strip>;
};
declare const gameRequests: {
  readonly 'controller:set': z.ZodObject<{
    target: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    layout: z.ZodObject<{
      id: z.ZodString;
      components: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"button">;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"dpad">;
        axes: z.ZodDefault<z.ZodEnum<{
          horizontal: "horizontal";
          vertical: "vertical";
          both: "both";
        }>>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"joystick">;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"touchpad">;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"text">;
        maxLength: z.ZodDefault<z.ZodInt>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"choice">;
        choices: z.ZodArray<z.ZodObject<{
          id: z.ZodString;
          label: z.ZodObject<{
            fr: z.ZodString;
            en: z.ZodString;
          }, z.core.$strip>;
        }, z.core.$strict>>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"drawing">;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"tilt">;
        axes: z.ZodDefault<z.ZodEnum<{
          horizontal: "horizontal";
          vertical: "vertical";
          both: "both";
        }>>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"label">;
        text: z.ZodOptional<z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"status">;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"cards">;
        spread: z.ZodDefault<z.ZodEnum<{
          single: "single";
          hand: "hand";
        }>>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"avatar">;
        player: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        label: z.ZodObject<{
          fr: z.ZodString;
          en: z.ZodString;
        }, z.core.$strip>;
        accent: z.ZodOptional<z.ZodInt>;
        state: z.ZodOptional<z.ZodEnum<{
          normal: "normal";
          disabled: "disabled";
          highlighted: "highlighted";
        }>>;
      }, z.core.$strict>], "kind">>;
      portrait: z.ZodOptional<z.ZodObject<{
        columns: z.ZodInt;
        rows: z.ZodInt;
        positions: z.ZodRecord<z.ZodString, z.ZodObject<{
          x: z.ZodInt;
          y: z.ZodInt;
          w: z.ZodDefault<z.ZodInt>;
          h: z.ZodDefault<z.ZodInt>;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
      landscape: z.ZodOptional<z.ZodObject<{
        columns: z.ZodInt;
        rows: z.ZodInt;
        positions: z.ZodRecord<z.ZodString, z.ZodObject<{
          x: z.ZodInt;
          y: z.ZodInt;
          w: z.ZodDefault<z.ZodInt>;
          h: z.ZodDefault<z.ZodInt>;
        }, z.core.$strict>>;
      }, z.core.$strict>>;
    }, z.core.$strict>;
  }, z.core.$strip>;
  readonly 'controller:state': z.ZodObject<{
    target: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    component: z.ZodString;
    state: z.ZodEnum<{
      normal: "normal";
      disabled: "disabled";
      highlighted: "highlighted";
    }>;
  }, z.core.$strip>;
  readonly 'match:end': z.ZodObject<{
    results: z.ZodArray<z.ZodObject<{
      playerId: z.ZodString;
      score: z.ZodInt;
      rank: z.ZodInt;
    }, z.core.$strip>>;
  }, z.core.$strip>;
  readonly 'achievement:unlock': z.ZodObject<{
    playerId: z.ZodString;
    achievementId: z.ZodString;
  }, z.core.$strip>;
};
declare const consoleEvents: {
  readonly 'sdk:ping': z.ZodObject<{}, z.core.$strip>;
  readonly 'sdk:error': z.ZodObject<{
    code: z.ZodEnum<{
      "protocol-version": "protocol-version";
      "invalid-message": "invalid-message";
      "unknown-type": "unknown-type";
      "invalid-payload": "invalid-payload";
      "rate-limited": "rate-limited";
      unauthorized: "unauthorized";
      forbidden: "forbidden";
      "room-not-found": "room-not-found";
      "room-full": "room-full";
      "invalid-state": "invalid-state";
      "nickname-rejected": "nickname-rejected";
      timeout: "timeout";
      internal: "internal";
    }>;
    about: z.ZodString;
    message: z.ZodString;
  }, z.core.$strip>;
  readonly 'player:input': z.ZodObject<{
    c: z.ZodString;
    k: z.ZodEnum<{
      down: "down";
      up: "up";
      move: "move";
      release: "release";
      start: "start";
      end: "end";
      swipe: "swipe";
      submit: "submit";
      stroke: "stroke";
      clear: "clear";
      select: "select";
      play: "play";
    }>;
    d: z.ZodOptional<z.ZodUnknown>;
    playerId: z.ZodString;
    t: z.ZodNumber;
  }, z.core.$strip>;
  readonly 'player:disconnected': z.ZodObject<{
    playerId: z.ZodString;
  }, z.core.$strip>;
  readonly 'player:left': z.ZodObject<{
    playerId: z.ZodString;
    reason: z.ZodEnum<{
      timeout: "timeout";
      left: "left";
      kicked: "kicked";
    }>;
  }, z.core.$strip>;
  readonly 'room:host-changed': z.ZodObject<{
    hostPlayerId: z.ZodString;
  }, z.core.$strip>;
  readonly 'accessibility:changed': z.ZodObject<{
    playerId: z.ZodString;
    options: z.ZodObject<{
      colorblindMode: z.ZodEnum<{
        none: "none";
        protanopia: "protanopia";
        deuteranopia: "deuteranopia";
        tritanopia: "tritanopia";
      }>;
      textSize: z.ZodEnum<{
        normal: "normal";
        large: "large";
        "x-large": "x-large";
      }>;
      slowMode: z.ZodBoolean;
      soundCaptions: z.ZodBoolean;
      noFlashing: z.ZodBoolean;
      noVibration: z.ZodBoolean;
      gestureButtons: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
  }, z.core.$strip>;
  readonly 'match:paused': z.ZodObject<{}, z.core.$strip>;
  readonly 'match:resumed': z.ZodObject<{}, z.core.$strip>;
};
declare const SWIPE_DIRECTIONS: readonly ["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"];
type SwipeDirection = (typeof SWIPE_DIRECTIONS)[number];
type LogEntry = {
  level: 'error';
  message: string;
};
type Send = (entry: LogEntry) => void;
declare class ErrorReporter {
  #private;
  constructor(target: EventTarget);
  attach(send: Send): void;
}
type Direction = 'up' | 'down' | 'left' | 'right';
type ButtonState = {
  held: boolean;
  pressed: boolean;
  released: boolean;
};
type DpadState = Record<Direction, boolean> & {
  pressed: Record<Direction, boolean>;
  released: Record<Direction, boolean>;
};
type JoystickState = {
  x: number;
  y: number;
};
type TouchpadState = {
  active: boolean;
  x: number;
  y: number;
  swipe: SwipeDirection | null;
};
type TiltState = {
  beta: number;
  gamma: number;
};
type PlayerInputView = {
  button: (id: string) => ButtonState;
  dpad: (id: string) => DpadState;
  joystick: (id: string) => JoystickState;
  touchpad: (id: string) => TouchpadState;
  tilt: (id: string) => TiltState;
};
type RawInput = {
  c: string;
  k: string;
  d?: unknown;
};
declare class InputState {
  #private;
  update(): void;
  get(playerId: string): PlayerInputView;
  /** @internal */
  push(playerId: string, input: RawInput): void;
  /** @internal Déconnexion, départ ou changement de manette : aucune touche ne reste tenue. */
  reset(playerId: string): void;
  /** @internal Pendant la pause, l'état reste à zéro. */
  setPaused(paused: boolean): void;
}
type EventPayload<T extends keyof typeof consoleEvents> = z.output<(typeof consoleEvents)[T]>;
type PlayerInput = Omit<EventPayload<'player:input'>, 'playerId'>;
type LeaveReason = EventPayload<'player:left'>['reason'];
type RefusedEvent = EventPayload<'sdk:error'>;
type MatchResult = z.input<(typeof gameRequests)['match:end']>['results'][number];
type PrivateUpdate = Omit<z.input<(typeof gameEvents)['player:private']>, 'playerId'>;
type SdkEvents = {
  input: [playerId: string, input: PlayerInput];
  'player-disconnected': [player: PublicPlayer];
  'player-left': [player: PublicPlayer, reason: LeaveReason];
  'host-changed': [player: PublicPlayer | null];
  'accessibility-changed': [playerId: string, options: AccessibilityOptions];
  paused: [];
  resumed: [];
  error: [error: RefusedEvent];
};
type SdkEventName = keyof SdkEvents;
type Handler<E extends SdkEventName> = (...args: SdkEvents[E]) => void;
type JoinAnswer = {
  accept: boolean;
  layout?: Layout;
};
type ResumeAnswer = {
  layout?: Layout;
};
type JoinHandler = (player: PublicPlayer) => JoinAnswer | Promise<JoinAnswer>;
type ResumeHandler = (player: PublicPlayer) => ResumeAnswer | Promise<ResumeAnswer>;
declare class Sdk {
  #private;
  readonly protocol: number;
  readonly input: InputState;
  readonly players: {
    list: () => PublicPlayer[];
  };
  readonly accessibility: {
    get: (playerId: string) => AccessibilityOptions | undefined;
    room: () => AccessibilityOptions;
  };
  readonly assets: {
    url: (id: string, density?: number) => string;
    srcset: (id: string) => string;
  };
  readonly controllers: {
    set: (layout: Layout, options?: {
      to?: string[];
    }) => Promise<void>;
    state: (component: string, state: ComponentState, options?: {
      to?: string[];
    }) => Promise<void>;
  };
  readonly match: {
    ready: () => void;
    pause: () => void;
    resume: () => void;
    crash: (reason: string) => void;
    end: (results: MatchResult[]) => Promise<void>;
  };
  readonly achievements: {
    unlock: (playerId: string, achievementId: string) => Promise<void>;
  };
  readonly turns: {
    set: (playerId: string) => void;
  };
  constructor(port: MessagePort, protocol: number, state: GameState, reporter: ErrorReporter);
  get state(): Readonly<GameState>;
  on<E extends SdkEventName>(event: E, handler: Handler<E>): () => void;
  onPlayerJoin(handler: JoinHandler): void;
  onPlayerResume(handler: ResumeHandler): void;
  sendPrivate(playerId: string, update: PrivateUpdate): void;
  vibrate(playerId: string, pattern: number[]): void;
}
export declare const REQUEST_TIMEOUT_MS = 5000;
export declare class SdkError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string);
}
export declare const PROTOCOL_VERSION = 1;
export declare function connect(): Promise<Sdk>;
export type { ButtonState, Direction, DpadState, InputState, JoinAnswer, JoystickState, LeaveReason, MatchResult, PlayerInput, PlayerInputView, PrivateUpdate, RefusedEvent, ResumeAnswer, Sdk, SdkEventName, SdkEvents, SwipeDirection, TiltState, TouchpadState };