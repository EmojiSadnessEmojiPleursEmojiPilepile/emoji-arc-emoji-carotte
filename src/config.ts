// Toutes les valeurs ajustables du jeu (GDD, section 15). Unités : tuiles et secondes.
// Les réglages du salon (settings.ts) en changent une partie avant chaque match.
export const CONFIG = {
  stepSeconds: 1 / 60,
  // Vitesse du jeu avec l'option « mode lent » d'un joueur du salon.
  slowModeSpeed: 0.6,

  startArrows: 3,
  maxArrows: 6,

  introSeconds: 3,
  roundEndSeconds: 3,
  scoresSeconds: 5,

  // Mode points (M-05).
  points: { kill: 1, roundWin: 2, bonus: 1, selfKill: -1 },

  // Seuil d'un geste sur la zone tactile, en fraction de sa largeur (environ 30 px).
  gestureThreshold: 0.1,
  // Inclinaison du joystick sous laquelle le lapin ne court pas.
  stickDeadZone: 0.3,

  // Lapin 1,5 fois plus grand qu'en v3 (0,8 × 1,1) : boîte de collision et dessin.
  player: { width: 1.2, height: 1.65 },
  bunnyScale: 1.5,
  gravity: 60,
  maxFallSpeed: 25,
  runSpeed: 9,
  // Hauteur d'un saut = vitesse² / (2 × gravité) : la vitesse varie comme la racine de la hauteur.
  jumpSpeed: 26.27,
  doubleJumpSpeed: 14.12,
  stompBounceSpeed: 24,
  // Période de grâce : un lapin qui vient de quitter le sol peut encore faire un saut depuis le sol.
  coyoteSeconds: 0.1,

  // Dash (MV-03) : 3 tuiles en 0,125 s, 1 s de recharge, un seul dash en l'air.
  dashLength: 3,
  dashSpeed: 24,
  dashCooldownSeconds: 1,

  // Temps minimum entre deux tirs d'un même lapin.
  shotCooldownSeconds: 0.2,
  arrowSpeed: 35.1,
  arrowGravity: 30,
  arrowLength: 1.5,
  // Carottes 1,5 fois plus grandes : dessin et marge de la pointe pour toucher un lapin.
  arrowScale: 1.5,
  arrowHitMargin: 0.15,
  // Un tir à l'horizontale part un peu vers le haut (8°) : il ne se plante pas trop vite dans le sol.
  horizontalShotLift: (8 * Math.PI) / 180,
  // Une flèche ne touche pas son tireur juste après le tir.
  ownerGraceSeconds: 0.15,

  // Power-ups (section 8).
  firstItemSeconds: 15,
  itemIntervalSeconds: 20,
  maxItems: 2,
  // Part des objets qui montrent leur power-up dans la bulle ; les autres restent mystère (« ? »).
  itemRevealChance: 0.5,
  itemSize: 0.8,
  arrowPowerShots: 9,
  // Flèches pièges : tirs offerts, hors carquois. Elles traversent les murs.
  trapArrowShots: 3,
  // Une flèche qui traverse les murs disparaît après ce délai, faute de mur pour l'arrêter.
  phaseArrowSeconds: 3,
  bounces: 3,
  // 1,5 fois la portée de la v3, comme la taille des lapins.
  explosionRadius: 2.4,
  // Écart des flèches de côté du tir multiple, en radians (environ 15°).
  multiShotSpread: 0.26,
  infiniteSeconds: 10,
  dizzySeconds: 15,
  reverseShotSeconds: 15,
  slowSeconds: 10,
  slowFactor: 0.6,
  // Portée d'une flèche hit-scan, en tuiles.
  hitscanRange: 64,

  // Éditeur de cartes : vitesse des curseurs, en tuiles par seconde.
  editorCursorSpeed: 10,

  // Mort subite (section 5).
  suddenDeathSeconds: 60,
  // Les bordures mortelles laissent au moins cette largeur au centre.
  borderMinGap: 4,
  borderSpeed: 0.35,
  hazardIntervalSeconds: 2,
  hazardWarningSeconds: 1,
  hazardSpeed: 28,
  // En mort subite, chaque lapin reçoit une flèche à cet intervalle (sans dépasser le maximum).
  suddenDeathReloadSeconds: 3,

  // Joueurs éliminés (section 11) : vote du prochain objet et pièges.
  ghostCursorSpeed: 14,
  ghostTrapCooldownSeconds: 8,
  voteOptions: 3,

  // Surfaces (v3).
  // Distance sous laquelle un lapin touche la face d'un pic, en tuiles.
  spikeContact: 0.05,
  // Épaisseur d'un pic, côté socle : le reste de la case est vide.
  spikeDepth: 0.5,
  // Vitesse donnée par une surface rebondissante : au-dessus, le lapin monte plus haut qu'un saut.
  bounceSpeed: 30,
  // Poussée sur le côté d'une surface rebondissante, puis durée pour revenir à zéro.
  bouncePush: 14,
  bouncePushSeconds: 0.35,
  // Rebonds d'une flèche sur les surfaces rebondissantes avant de se planter.
  surfaceBounces: 8,
  // Dans une zone qui ralentit, le temps passe à cette vitesse pour les lapins et les flèches.
  slowZoneFactor: 0.5,
  // Un bloc qui s'effondre casse après ce temps, puis revient après ce temps.
  crumbleSeconds: 0.6,
  crumbleRespawnSeconds: 5,
  // Une flèche qui fait plusieurs fois le tour de haut en bas disparaît.
  maxVerticalWraps: 2,
} as const;
