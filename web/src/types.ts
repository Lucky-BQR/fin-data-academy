export type StudyStatus = 'unlearned' | 'familiar' | 'mastered';
export type ThemeMode = 'obsidian' | 'terminal' | 'light' | 'paper';
export type NavTab = 'dashboard' | 'atlas' | 'academy' | 'explorer' | 'comparator' | 'sandbox' | 'lab' | 'quant' | 'portfolio' | 'drill' | 'review';
export type Sm2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface CrisisDecisionRecord {
  scenarioId: string;
  choiceIndex: number;
  returnPct: number;
  playedAt: string;
}

export type RadarSignalLevel = 'green' | 'neutral' | 'red';

export interface ReviewLogEntry {
  id: string;
  periodLabel: string; // 如 "2026-12 月度宏观与学习复盘"
  cycleType: '周度复盘' | '月度复盘' | '季/年度复盘' | '事件专题复盘';
  createdAt: string;
  macroRegime: string; // 如 "低利率资产荒" / "软着陆宽松" / "再通胀/滞胀" / "衰退防御"
  radarSignals: {
    credit: RadarSignalLevel; // HY OAS 信用利差
    curve: RadarSignalLevel; // 2s10s 收益率曲线
    commodity: RadarSignalLevel; // 铜金比 & 商品期限结构
    breadth: RadarSignalLevel; // 市场宽度 & ERP / AH溢价
    sentiment: RadarSignalLevel; // COT / 新发基金 / 回购情绪
  };
  waterValveNote: string; // 全球中美水龙头快照记录
  coreThesis: string; // 本期核心研判与主要学习收获
  falsifiableKpis: string; // 2个未来可证伪的客观验证KPI
  biasChecked: string[]; // 本期行为偏差自省
  actionPlan: string; // 下一周期学习/演练/观察行动清单
  retroVerdict?: string; // 几个月后回看验证：当初看对/看错了什么？
}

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
