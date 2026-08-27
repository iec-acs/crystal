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

export type AnisotropicU = {
  u11: number;
  u22: number;
  u33: number;
  u12: number;
  u13: number;
  u23: number;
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
  uAniso?: AnisotropicU;
  wyckoff?: string;
  multiplicity?: number;
  siteSymmetry?: string;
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

export type CodRecord = {
  id: string;
  formula?: string;
  calculatedFormula?: string;
  mineral?: string;
  commonName?: string;
  spaceGroup?: string;
  spaceGroupNumber?: number;
  a?: number;
  b?: number;
  c?: number;
  alpha?: number;
  beta?: number;
  gamma?: number;
  volume?: number;
  temperatureK?: number;
  authors?: string;
  title?: string;
  journal?: string;
  year?: number;
  doi?: string;
  hasCoordinates?: boolean;
  raw?: Record<string, unknown>;
};

export type LiteratureRecord = {
  doi?: string;
  title: string;
  authors: string[];
  journal?: string;
  year?: number;
  abstract?: string;
  url?: string;
  citedBy?: number;
  type?: string;
};
