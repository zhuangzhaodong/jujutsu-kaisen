type Scene = 'shadow' | 'spiral' | 'blades' | 'shrine' | 'purple';

export interface UltimateCue {
  scene: Scene;
  name: string;
  tint: string;
  duration: number;
}

export const PLAYER_CINEMATICS: Partial<Record<string, UltimateCue>> = {
  'gojo-purple': { scene: 'purple', name: '虚式 · 茈', tint: '#edbcff', duration: 23 },
  'megumi-domain': { scene: 'shadow', name: '嵌合暗翳庭', tint: '#dceee9', duration: 36 },
  'megumi-combination': { scene: 'shadow', name: '十影协同', tint: '#f0ece1', duration: 29 },
  'geto-uzumaki': { scene: 'spiral', name: '极之番 · 漩涡', tint: '#ffd091', duration: 33 },
  'yuta-domain': { scene: 'blades', name: '真赝相爱 · 狂风剑岚', tint: '#d4ecff', duration: 45 },
};
