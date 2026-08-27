import type { SymmetrySource } from './spacegroup';

export type Vec3 = [number, number, number];

export type Cell = {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
};

export type AtomSite = {
  label: string;
  element: string;
  x: number;
  y: number;
  z: number;
  occupancy: number;
  uIso?: number;
  bIso?: number;
  wyckoff?: string;
};

export type ParsedCif = {
  dataName?: string;
  name?: string;
  formula?: string;
  cell?: Cell;
  spaceGroup?: string;
  spaceGroupNumber?: number;
  crystalSystem?: string;
  temperatureK?: number;
  density?: number;
  z?: number;
  rFactor?: number;
  atoms: AtomSite[];
  symOps: string[];
  symmetrySource: SymmetrySource;
  rawTags: Record<string, string>;
  warnings: string[];
};

export type Reflection = {
  h: number;
  k: number;
  l: number;
  d: number;
  twoTheta: number;
  intensity: number;
};
