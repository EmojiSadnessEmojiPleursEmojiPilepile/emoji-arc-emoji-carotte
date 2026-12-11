// Toutes les valeurs ajustables du jeu (GDD, section 15). Unités : tuiles et secondes.
export const CONFIG = {
  stepSeconds: 1 / 60,
  // Vitesse du jeu avec l'option « mode lent » d'un joueur du salon.
  slowModeSpeed: 0.6,

  startArrows: 3,
  maxArrows: 6,

  roundsToWin: 5,
  introSeconds: 3,
  roundEndSeconds: 3,
  scoresSeconds: 5,

  // Seuil d'un geste sur la zone tactile, en fraction de sa largeur (environ 30 px).
  gestureThreshold: 0.1,
  // Inclinaison du joystick sous laquelle le lapin ne court pas.
  stickDeadZone: 0.3,

  player: { width: 0.8, height: 1.1 },
  gravity: 60,
  maxFallSpeed: 25,
  runSpeed: 9,
  // Hauteur d'un saut = vitesse² / (2 × gravité) : la vitesse varie comme la racine de la hauteur.
  jumpSpeed: 26.27,
  doubleJumpSpeed: 14.12,
  stompBounceSpeed: 24,

  // Temps minimum entre deux tirs d'un même lapin.
  shotCooldownSeconds: 0.2,
  arrowSpeed: 35.1,
  arrowGravity: 36,
  arrowLength: 1,
  // Une flèche ne touche pas son tireur juste après le tir.
  ownerGraceSeconds: 0.15,
} as const;
