export type StudyStatus = 'unlearned' | 'familiar' | 'mastered';
export type NavTab = 'dashboard' | 'atlas' | 'academy' | 'explorer' | 'comparator' | 'sandbox' | 'lab' | 'drill';
export type Sm2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Sm2CardState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number; // Unix ms timestamp
  lastReviewedAt: number;
}

export interface ColumnMeta {
  key: string;
  label: string;
}

export interface ModuleMeta {
  id: string;
  sheetName: string;
  shortName: string;
  title: string;
  subtitle: string;
  group: string;
  color: string;
  count: number;
  columns: ColumnMeta[];
}

export interface FuturesCalcSpec {
  multiplier: number;
  tick: number;
  margin_rate: number;
  sample_price: number;
  currency: 'CNY' | 'USD' | 'HKD' | string;
  unit_label: string;
}

export interface DataItem {
  uid: string;
  seq: number;
  moduleId: string;
  moduleName: string;
  sheetName: string;
  group: string;
  color: string;
  category: string;
  name: string;
  code: string;
  level: 'L1入门' | 'L2进阶' | 'L3机构' | string;
  tags: string[];
  relatedCodes: string[];
  summary: string;
  pitfall: string;
  fields: Record<string, string>;
  calc?: FuturesCalcSpec;
}

export interface FuturesContract extends FuturesCalcSpec {
  uid: string;
  code: string;
  name: string;
  exchange: string;
  category: string;
}

export interface MacroImpact {
  asset: string;
  code: string;
  dir: 'up' | 'down' | 'neutral';
  strength: number;
  reason: string;
}

export interface MacroScenario {
  id: string;
  title: string;
  trigger: string;
  key_metrics: string[];
  summary: string;
  caveat: string;
  impacts: MacroImpact[];
}

export interface IndustryChain {
  id: string;
  name: string;
  color: string;
  upstream: string;
  midstream: string;
  downstream: string;
  equity_etf: string[];
  key_ratio: string;
}

export interface ComparePreset {
  id: string;
  title: string;
  desc: string;
  codes: string[];
}

export interface QuizQuestion {
  id: string;
  module: string;
  level: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface OfficialSource {
  name: string;
  url: string;
  category: string;
  desc: string;
}

export interface GraphNode {
  id: string;
  name: string;
  fullName: string;
  code: string;
  moduleName: string;
  category: number;
  degree: number;
  symbolSize: number;
}

export interface KnowledgeGraphPayload {
  categories: { name: string; itemStyle: { color: string } }[];
  nodes: GraphNode[];
  links: { source: string; target: string }[];
}

export interface MarketPulseItem {
  name: string;
  code: string;
  lookupCode: string;
  group: string;
  price: number;
  changePct: number;
  decimals: number;
  isLive: boolean;
}

export interface MarketPulsePayload {
  mode: string;
  updatedAt: string;
  sourceNote: string;
  liveCount: number;
  totalCount: number;
  items: MarketPulseItem[];
}

export interface AtlasHub {
  id: string;
  name: string;
  en: string;
  coord: [number, number];
  size: number;
  region: string;
  sessionKey: 'us' | 'cme' | 'eu' | 'cn' | 'hk' | 'jpkr' | string;
  economyCode: string;
  exchanges: string;
  role: string;
  flagship: string;
  lookupCodes: string[];
}

export interface AtlasCapitalFlow {
  from: [number, number];
  to: [number, number];
  name: string;
  color: string;
  desc: string;
}

export interface AtlasCommodityNode {
  name: string;
  coord: [number, number];
  kind: 'resource' | 'consumer' | 'chokepoint' | string;
  color: string;
  detail: string;
  lookup: string;
}

export interface AtlasFlowEdge {
  from: [number, number];
  to: [number, number];
  name: string;
  color: string;
}

export interface AtlasTechNode {
  name: string;
  coord: [number, number];
  color: string;
  detail: string;
  lookup: string;
}

export interface AtlasCrisisEpicenter {
  name: string;
  coord: [number, number];
  year: string;
  metrics: string;
  lookup: string;
}

export interface GlobalAtlasPayload {
  hubs: AtlasHub[];
  capitalFlows: AtlasCapitalFlow[];
  commodityNodes: AtlasCommodityNode[];
  commodityFlows: AtlasFlowEdge[];
  techNodes: AtlasTechNode[];
  techFlows: AtlasFlowEdge[];
  crisisEpicenters: AtlasCrisisEpicenter[];
}

export interface AcademyEquation {
  label: string;
  formula: string;
  note: string;
}

export interface AcademySectionTable {
  headers: string[];
  rows: string[][];
}

export interface AcademyCallout {
  type: 'pitfall' | 'insight' | 'case' | string;
  title: string;
  text: string;
}

export interface AcademySection {
  heading: string;
  lead?: string;
  bullets?: string[];
  table?: AcademySectionTable;
  callout?: AcademyCallout;
}

export interface AcademyLinkedTool {
  tab: NavTab;
  label: string;
  hint: string;
}

export interface AcademyChapter {
  id: string;
  volume: string;
  volumeCode: string;
  volumeColor: string;
  chapterNum: number;
  title: string;
  subtitle: string;
  level: string;
  readMinutes: number;
  coreQuestion: string;
  keyEquations: AcademyEquation[];
  sections: AcademySection[];
  relatedCodes: string[];
  linkedTools: AcademyLinkedTool[];
  selfCheck: string[];
}

export interface DatabasePayload {
  meta: {
    version: string;
    generatedAt: string;
    totalItems: number;
    totalModules: number;
    totalQuizzes: number;
    totalChapters?: number;
    excelFileName: string;
  };
  modules: ModuleMeta[];
  items: DataItem[];
  futuresContracts: FuturesContract[];
  macroScenarios: MacroScenario[];
  industryChains: IndustryChain[];
  comparePresets: ComparePreset[];
  quizBank: QuizQuestion[];
  knowledgeGraph: KnowledgeGraphPayload;
  globalAtlas: GlobalAtlasPayload;
  academyChapters: AcademyChapter[];
  officialSources: OfficialSource[];
}
