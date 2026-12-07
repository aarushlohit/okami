/**
 * BlueMoon Groups Centralized Asset Registry
 * Provides type-safe access to production image assets.
 */
export const bluemoonAssets = {
  // Landing hero and primary product identity
  globeHero: '/assets/blueoribitalglassglobe_landing.png',

  // Marketing hero & cinematic final CTA
  mountains: '/assets/majesticsnowymoutains.png',

  // Split-screen executive authentication visual
  luxuryLounge: '/assets/twilightluxuryloungeoverllokingthecitiy.png',

  // Atmospheric blue cloud and light textures
  cloudWaves: '/assets/ethernalbluecloudlightwaves.png',

  // Glass wavy overlays and backdrop textures
  glassWaves: '/assets/dreamyblueglasswavyoverlay.png',

  // 3D translucent ribbon decoration
  infinityRibbon: '/assets/translucentblueinfinityribbon.png',

  // AI assistant interface visual
  aiDashboard: '/assets/futuristicAIorbitaldashboardinterface.png',

  // Cybersecurity shield emblem for Security Lab
  shieldEmblem: '/assets/glassycybersecurityshieldemblem.png',

  // CRM team and customer avatars grid
  teamGrid: '/assets/glossy3d avatarteamgrid.png',

  // Orbital loading core for high-priority loading states
  loadingCore: '/assets/futuristicblueorbitalloadingcore.png',

  // Workspace creation and onboarding terrace visual
  mountainTerrace: '/assets/futuristicmountainterraceaboveclouds.png',
} as const;

export type BlueMoonAssetKey = keyof typeof bluemoonAssets;
