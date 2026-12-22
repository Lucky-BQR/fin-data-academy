import React, { useState, useMemo, useEffect } from 'react';
import * as echarts from 'echarts';
import { feature } from 'topojson-client';
import worldTopo from 'world-atlas/countries-110m.json';
import {
  Globe2,
  Landmark,
  ArrowRightLeft,
  Anchor,
  Cpu,
  Flame,
  Radio,
  MapPin,
  ShieldAlert,
  ExternalLink,
  Compass,
  ZoomIn,
  RotateCcw,
  Layers,
  Activity,
} from 'lucide-react';
import { db, findItemByRelatedCode } from '../data/db';
import { EChartBox } from '../components/EChartBox';
import type {
  DataItem,
  AtlasHub,
  AtlasCapitalFlow,
  AtlasCommodityNode,
  AtlasTechNode,
  AtlasCrisisEpicenter,
} from '../types';

/** 检测某个多边形环是否跨越 ±180° 日界线（避免等经纬投影拉出横贯全图的伪直线） */
function ringCrossesAntimeridian(ring: number[][]): boolean {
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) return true;
  }
  return false;
}

// 注册离线高精度世界矢量地图（剔除南极洲 + 清理跨 ±180° 经线拉伸伪影）
let worldMapRegistered = false;
function ensureWorldMapRegistered() {
  if (worldMapRegistered) return;
  const geo: any = feature(worldTopo as any, (worldTopo as any).objects.countries);
  geo.features = (geo.features || [])
    .filter((f: any) => f?.properties?.name !== 'Antarctica')
    .map((f: any) => {
      const geom = f.geometry;
      if (!geom) return f;
      if (geom.type === 'Polygon') {
        const cleanRings = geom.coordinates.filter((r: number[][]) => !ringCrossesAntimeridian(r));
        if (cleanRings.length === 0) return null;
        return { ...f, geometry: { ...geom, coordinates: cleanRings } };
      }
      if (geom.type === 'MultiPolygon') {
        const cleanPolys = geom.coordinates
          .map((poly: number[][][]) => poly.filter((r) => !ringCrossesAntimeridian(r)))
          .filter((poly: number[][][]) => poly.length > 0);
        if (cleanPolys.length === 0) return null;
        return { ...f, geometry: { ...geom, coordinates: cleanPolys } };
      }
      return f;
    })
    .filter(Boolean);

  echarts.registerMap('world_fin', geo);
  worldMapRegistered = true;
}

type AtlasLayer = 'hubs' | 'flows' | 'commodities' | 'tech' | 'crisis';

type SelectedTarget =
  | { type: 'hub'; data: AtlasHub }
  | { type: 'flow'; data: AtlasCapitalFlow }
  | { type: 'commodity'; data: AtlasCommodityNode }
  | { type: 'tech'; data: AtlasTechNode }
  | { type: 'crisis'; data: AtlasCrisisEpicenter }
  | { type: 'economy'; data: DataItem };

interface ViewportPreset {
  id: string;
  label: string;
  center: [number, number];
  zoom: number;
}

const VIEWPORTS: ViewportPreset[] = [
  { id: 'global', label: '全球全景', center: [20, 18], zoom: 1.2 },
  { id: 'asia', label: '东亚与亚太', center: [115, 22], zoom: 2.85 },
  { id: 'eu_us', label: '欧美金融轴', center: [-30, 44], zoom: 2.35 },
  { id: 'resource', label: '中东/红海咽喉', center: [52, 18], zoom: 2.7 },
];

// 为密集区域枢纽指定错开方位，全局视角清爽不打架
const HUB_LABEL_POS: Record<string, string> = {
  hub_ny: 'right',
  hub_chi: 'left',
  hub_tor: 'top',
  hub_lon: 'left',
  hub_par: 'bottom',
  hub_fra: 'top',
  hub_zur: 'right',
  hub_bj: 'top',
  hub_sh: 'right',
  hub_sz: 'left',
  hub_hk: 'bottom',
  hub_tp: 'right',
  hub_tyo: 'right',
  hub_sel: 'top',
  hub_sg: 'bottom',
  hub_bom: 'left',
  hub_ruh: 'left',
  hub_syd: 'top',
  hub_sao: 'right',
  hub_hcm: 'right',
};

// 地图上精炼短标（完整详名展示在悬浮卡片与右侧档案面板）
function getShortCommodityLabel(name: string): string {
  const map: [string, string][] = [
    ['西澳皮尔巴拉', '西澳铁矿/锂'],
    ['巴西帕拉', '巴西豆/铁/糖'],
    ['智利/秘鲁', '安第斯铜/锂'],
    ['美国库欣', '美库欣油/豆'],
    ['中东波斯湾', '波斯湾油气'],
    ['印尼苏拉威西', '印尼镍/棕榈'],
    ['几内亚铝土矿', '几内亚铝土/铁'],
    ['刚果(金)', '刚果铜钴/铂'],
    ['缅甸佤邦', '缅甸锡矿'],
    ['中国沿海港口', '中国沿海45港'],
    ['霍尔木兹海峡', '霍尔木兹'],
    ['红海曼德海峡', '红海/苏伊士'],
    ['马六甲海峡', '马六甲'],
    ['巴拿马运河', '巴拿马运河'],
    ['黑海博斯普鲁斯', '黑海粮道'],
    ['好望角绕行线', '好望角绕行'],
  ];
  for (const [prefix, short] of map) {
    if (name.includes(prefix)) return short;
  }
  return name.replace('▲ ', '').split('(')[0].slice(0, 7);
}

function getTechNodeConfig(name: string): { short: string; pos: string } {
  if (name.includes('硅谷')) return { short: '硅谷 AI芯片设计', pos: 'top' };
  if (name.includes('荷兰')) return { short: '荷兰 ASML光刻机', pos: 'top' };
  if (name.includes('日本')) return { short: '日本 设备/光刻胶', pos: 'right' };
  if (name.includes('韩国')) return { short: '韩国 HBM内存', pos: 'top' };
  if (name.includes('台湾')) return { short: '中国台湾 台积电代工', pos: 'bottom' };
  return { short: '中国大陆 光模块/国产', pos: 'left' };
}

const LAYER_TABS: {
  id: AtlasLayer;
  label: string;
  shortDesc: string;
  icon: React.ElementType;
  badgeColor: string;
}[] = [
  {
    id: 'hubs',
    label: '20大金融枢纽',
    shortDesc: '实时开盘灯塔 · 交易所与定价权',
    icon: Landmark,
    badgeColor: 'text-emerald-500',
  },
  {
    id: 'flows',
    label: '央行与资金光流',
    shortDesc: '美元水龙头 · 日元套息 · 沪深港通',
    icon: ArrowRightLeft,
    badgeColor: 'text-sky-500',
  },
  {
    id: 'commodities',
    label: '大宗产区与咽喉',
    shortDesc: '全球矿仓航线 + 6大海上警戒海峡',
    icon: Anchor,
    badgeColor: 'text-amber-500',
  },
  {
    id: 'tech',
    label: 'AI算力芯片闭环',
    shortDesc: '硅谷→ASML→日韩HBM→台湾→大陆光模块',
    icon: Cpu,
    badgeColor: 'text-purple-500',
  },
  {
    id: 'crisis',
    label: '金融史危机震中',
    shortDesc: '1987~2025 极端冲击地理复盘',
    icon: Flame,
    badgeColor: 'text-rose-500',
  },
];

/** 判断北美夏令时 (3月第2周日 ~ 11月第1周日) */
function isUsDst(date: Date): boolean {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  if (m > 3 && m < 11) return true;
  if (m < 3 || m > 11) return false;
  const nthSunday = (monthIndex: number, n: number) => {
    const d = new Date(y, monthIndex, 1);
    const offset = (7 - d.getDay()) % 7;
    return 1 + offset + (n - 1) * 7;
  };
  if (m === 3) return date.getDate() >= nthSunday(2, 2);
  return date.getDate() < nthSunday(10, 1);
}

/** 根据北京时间实时判断某金融枢纽是否正在开盘 */
function isHubLive(hub: AtlasHub, now: Date): boolean {
  const dow = now.getDay(); // 0=日, 6=六
  const h = now.getHours() + now.getMinutes() / 60;
  const dst = isUsDst(now);

  // 沙特利雅得特殊机制：周日至周四开盘 (北京时间约 15:00-20:00)
  if (hub.id === 'hub_ruh') {
    if (dow === 5 || dow === 6) return false;
    return h >= 15 && h < 20;
  }

  if (dow === 0) return false;
  if (dow === 6) {
    if (hub.sessionKey === 'us') return h < (dst ? 4 : 5);
    if (hub.sessionKey === 'cme') return h < 5;
    if (hub.sessionKey === 'hk') return h < 3;
    return false;
  }

  switch (hub.sessionKey) {
    case 'cn':
      return (h >= 9 && h < 11.5) || (h >= 13 && h < 15.25) || h >= 21 || h < 2.5;
    case 'hk':
      return (h >= 9.5 && h < 12) || (h >= 13 && h < 16) || h >= 17.25 || h < 3;
    case 'jpkr':
      return (h >= 8 && h < 10.5) || (h >= 11.5 && h < 14.5);
    case 'eu':
      return dst ? h >= 15 && h < 23.5 : h >= 16 || h < 0.5;
    case 'us':
      return dst ? h >= 21.5 || h < 4 : h >= 22.5 || h < 5;
    case 'cme':
      return h >= 6 || h < 5.25;
    default:
      return false;
  }
}

interface GlobalAtlasProps {
  theme: 'dark' | 'light';
  onSelectItem: (item: DataItem) => void;
}

export const GlobalAtlas: React.FC<GlobalAtlasProps> = ({ theme, onSelectItem }) => {
  ensureWorldMapRegistered();
  const isDark = theme === 'dark';
  const atlas = db.globalAtlas;

  const economies = useMemo(
    () => db.items.filter((it) => it.moduleId === 'global_economies'),
    []
  );

  const economyByCode = useMemo(() => {
    const map: Record<string, DataItem> = {};
    for (const ec of economies) {
      map[ec.code] = ec;
    }
    return map;
  }, [economies]);

  const [layer, setLayer] = useState<AtlasLayer>('hubs');
  const [viewport, setViewport] = useState<ViewportPreset>(VIEWPORTS[0]);
  const [selected, setSelected] = useState<SelectedTarget>(() => ({
    type: 'hub',
    data: atlas.hubs[6], // 默认聚焦上海枢纽
  }));
  const [economyRegionFilter, setEconomyRegionFilter] = useState<string>('全部');
  const [nowMinuteTick, setNowMinuteTick] = useState(() => new Date());
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  // 移动端默认关闭地图拖拽防止劫持手指上下滑页，可随时一键解锁双指缩放漫游
  const [mobileRoamUnlocked, setMobileRoamUnlocked] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowMinuteTick(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const handleSwitchLayer = (next: AtlasLayer) => {
    setLayer(next);
    if (next === 'hubs') {
      setSelected({ type: 'hub', data: atlas.hubs[6] });
    } else if (next === 'flows') {
      setSelected({ type: 'flow', data: atlas.capitalFlows[2] });
    } else if (next === 'commodities') {
      const hormuz = atlas.commodityNodes.find((n) => n.kind === 'chokepoint') || atlas.commodityNodes[0];
      setSelected({ type: 'commodity', data: hormuz });
    } else if (next === 'tech') {
      setSelected({ type: 'tech', data: atlas.techNodes[4] });
    } else if (next === 'crisis') {
      setSelected({ type: 'crisis', data: atlas.crisisEpicenters[0] });
    }
  };

  const hubLiveMap = useMemo(() => {
    const m: Record<string, boolean> = {};
    for (const h of atlas.hubs) {
      m[h.id] = isHubLive(h, nowMinuteTick);
    }
    return m;
  }, [atlas.hubs, nowMinuteTick]);

  const liveHubCount = useMemo(
    () => Object.values(hubLiveMap).filter(Boolean).length,
    [hubLiveMap]
  );

  // 构建高清无发糊的 ECharts 世界作战地图 Option
  const mapOption = useMemo(() => {
    const oceanBg = isDark ? '#070D19' : '#EEF4FA';
    const landColor = isDark ? '#132038' : '#FFFFFF';
    const landBorder = isDark ? '#263B5E' : '#CBD5E1';
    const landHover = isDark ? '#1E3354' : '#DBEAFE';
    const labelOutline = isDark ? '#070D19' : '#FFFFFF';
    const tooltipBg = isDark ? 'rgba(11, 17, 32, 0.96)' : 'rgba(255, 255, 255, 0.97)';
    const tooltipBorder = isDark ? '#334155' : '#CBD5E1';
    const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

    const sharpLabelBase = {
      textBorderColor: labelOutline,
      textBorderWidth: 2.5,
      textShadowBlur: 0,
      fontFamily: 'system-ui, -apple-system, "Microsoft YaHei", sans-serif',
    };

    const series: any[] = [];

    if (layer === 'hubs') {
      const openHubs = atlas.hubs
        .filter((h) => hubLiveMap[h.id])
        .map((h) => ({
          name: h.name.split('/')[0],
          value: [...h.coord, h.size],
          hub: h,
          isOpen: true,
          label: { position: HUB_LABEL_POS[h.id] || 'right' },
        }));
      const closedHubs = atlas.hubs
        .filter((h) => !hubLiveMap[h.id])
        .map((h) => ({
          name: h.name.split('/')[0],
          value: [...h.coord, h.size],
          hub: h,
          isOpen: false,
          label: { position: HUB_LABEL_POS[h.id] || 'right' },
        }));

      series.push(
        {
          name: '实时开盘枢纽',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 3,
          rippleEffect: { brushType: 'stroke', scale: 3.2, period: 3.6 },
          symbolSize: (val: number[]) => Math.max(9, (val[2] || 16) * 0.68),
          itemStyle: {
            color: '#10B981',
            shadowBlur: 10,
            shadowColor: 'rgba(16,185,129,0.75)',
          },
          label: {
            show: true,
            distance: 5,
            formatter: '{b}',
            color: isDark ? '#6EE7B7' : '#047857',
            fontSize: 11,
            fontWeight: 700,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: openHubs,
        },
        {
          name: '休市中枢纽',
          type: 'scatter',
          coordinateSystem: 'geo',
          zlevel: 2,
          symbolSize: (val: number[]) => Math.max(8, (val[2] || 14) * 0.58),
          itemStyle: {
            color: isDark ? '#38BDF8' : '#2563EB',
            borderColor: isDark ? '#0F172A' : '#FFFFFF',
            borderWidth: 1.5,
          },
          label: {
            show: true,
            distance: 5,
            formatter: '{b}',
            color: isDark ? '#E2E8F0' : '#1E293B',
            fontSize: 10.5,
            fontWeight: 600,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: closedHubs,
        }
      );
    } else if (layer === 'flows') {
      series.push(
        {
          name: '跨境资金流光轨',
          type: 'lines',
          coordinateSystem: 'geo',
          zlevel: 3,
          effect: {
            show: true,
            period: 5,
            trailLength: 0.35,
            symbol: 'arrow',
            symbolSize: 7,
          },
          lineStyle: {
            width: 2.2,
            opacity: 0.78,
            curveness: 0.24,
          },
          data: atlas.capitalFlows.map((fl) => ({
            name: fl.name,
            coords: [fl.from, fl.to],
            lineStyle: { color: fl.color },
            effect: { color: fl.color },
            flow: fl,
          })),
        },
        {
          name: '央行与金融枢纽锚点',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 2,
          rippleEffect: { brushType: 'stroke', scale: 2.4, period: 5 },
          symbolSize: 9,
          itemStyle: { color: '#38BDF8' },
          label: {
            show: true,
            distance: 5,
            formatter: '{b}',
            color: isDark ? '#E2E8F0' : '#1E293B',
            fontSize: 10,
            fontWeight: 600,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: atlas.hubs.map((h) => ({
            name: h.name.split('/')[0],
            value: [...h.coord, h.size],
            hub: h,
            label: { position: HUB_LABEL_POS[h.id] || 'top' },
          })),
        }
      );
    } else if (layer === 'commodities') {
      const resources = atlas.commodityNodes.filter((n) => n.kind === 'resource');
      const consumers = atlas.commodityNodes.filter((n) => n.kind === 'consumer');
      const chokepoints = atlas.commodityNodes.filter((n) => n.kind === 'chokepoint');

      series.push(
        {
          name: '全球大宗海运航线',
          type: 'lines',
          coordinateSystem: 'geo',
          zlevel: 2,
          effect: {
            show: true,
            period: 6,
            trailLength: 0.28,
            symbol: 'circle',
            symbolSize: 5,
          },
          lineStyle: { width: 1.8, opacity: 0.72, curveness: 0.2 },
          data: atlas.commodityFlows.map((f) => ({
            name: f.name,
            coords: [f.from, f.to],
            lineStyle: { color: f.color },
            effect: { color: f.color },
          })),
        },
        {
          name: '战略大宗产区',
          type: 'scatter',
          coordinateSystem: 'geo',
          zlevel: 3,
          symbolSize: 11,
          label: {
            show: true,
            position: 'right',
            distance: 5,
            formatter: (p: any) => getShortCommodityLabel(String(p.name)),
            color: isDark ? '#FDE68A' : '#92400E',
            fontSize: 10.5,
            fontWeight: 600,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: resources.map((n) => ({
            name: n.name,
            value: [...n.coord, 1],
            itemStyle: { color: n.color, borderColor: labelOutline, borderWidth: 1.5 },
            commodity: n,
          })),
        },
        {
          name: '超级实体消费终点',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 4,
          symbol: 'diamond',
          symbolSize: 15,
          rippleEffect: { brushType: 'stroke', scale: 3.0, period: 3.5 },
          label: {
            show: true,
            position: 'top',
            distance: 6,
            formatter: '中国沿海45港总枢纽',
            color: isDark ? '#7DD3FC' : '#0369A1',
            fontSize: 11,
            fontWeight: 700,
            ...sharpLabelBase,
          },
          data: consumers.map((n) => ({
            name: n.name,
            value: [...n.coord, 1],
            itemStyle: { color: n.color },
            commodity: n,
          })),
        },
        {
          name: '6大地缘海上咽喉警戒',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 5,
          symbol: 'triangle',
          symbolSize: 14,
          rippleEffect: { brushType: 'stroke', scale: 3.4, period: 2.8 },
          label: {
            show: true,
            position: 'bottom',
            distance: 5,
            formatter: (p: any) => getShortCommodityLabel(String(p.name)),
            color: isDark ? '#FDA4AF' : '#BE123C',
            fontSize: 10.5,
            fontWeight: 700,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: chokepoints.map((n) => ({
            name: n.name,
            value: [...n.coord, 1],
            itemStyle: {
              color: n.color,
              shadowBlur: 12,
              shadowColor: 'rgba(255,46,99,0.8)',
            },
            commodity: n,
          })),
        }
      );
    } else if (layer === 'tech') {
      series.push(
        {
          name: 'AI与半导体供应链闭环',
          type: 'lines',
          coordinateSystem: 'geo',
          zlevel: 3,
          effect: {
            show: true,
            period: 4.5,
            trailLength: 0.38,
            symbol: 'arrow',
            symbolSize: 8,
          },
          lineStyle: { width: 2.4, opacity: 0.85 },
          data: atlas.techFlows.map((f) => {
            // 东亚回流北美硅谷的航线采用负曲率向北弧线，直连美西不向下弯折
            const isEastToWestReturn = f.from[0] > 100 && f.to[0] < -100;
            return {
              name: f.name,
              coords: [f.from, f.to],
              lineStyle: {
                color: f.color,
                curveness: isEastToWestReturn ? -0.22 : 0.24,
              },
              effect: { color: f.color },
            };
          }),
        },
        {
          name: '全球AI半导体卡脖子节点',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 4,
          rippleEffect: { brushType: 'stroke', scale: 3.2, period: 3.5 },
          symbolSize: 14,
          label: {
            show: true,
            distance: 6,
            formatter: (p: any) => getTechNodeConfig(String(p.name)).short,
            color: isDark ? '#F8FAFC' : '#0F172A',
            fontSize: 11,
            fontWeight: 700,
            ...sharpLabelBase,
          },
          labelLayout: { hideOverlap: true },
          data: atlas.techNodes.map((n) => ({
            name: n.name,
            value: [...n.coord, 1],
            label: { position: getTechNodeConfig(n.name).pos },
            itemStyle: {
              color: n.color,
              shadowBlur: 12,
              shadowColor: n.color,
            },
            tech: n,
          })),
        }
      );
    } else if (layer === 'crisis') {
      series.push({
        name: '金融史极端危机地理震中',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 4,
        rippleEffect: { brushType: 'stroke', scale: 3.8, period: 2.8 },
        symbolSize: 13,
        itemStyle: {
          color: '#EF4444',
          shadowBlur: 14,
          shadowColor: 'rgba(239,68,68,0.8)',
        },
        label: {
          show: true,
          position: 'right',
          distance: 6,
          formatter: (p: any) => `${p.data.crisis.year}`,
          color: isDark ? '#FCA5A5' : '#B91C1C',
          fontSize: 10.5,
          fontWeight: 700,
          ...sharpLabelBase,
        },
        labelLayout: { hideOverlap: true },
        data: atlas.crisisEpicenters.map((c) => ({
          name: c.name,
          value: [...c.coord, 1],
          crisis: c,
        })),
      });
    }

    return {
      backgroundColor: oceanBg,
      tooltip: {
        trigger: 'item',
        confine: true,
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: tooltipText, fontSize: 12 },
        formatter: (params: any) => {
          const d = params.data;
          if (!d) return params.name || '';
          if (d.hub) {
            const h: AtlasHub = d.hub;
            const live = hubLiveMap[h.id];
            return `<div style="max-width:280px;white-space:normal;line-height:1.5">
              <div style="font-weight:700;font-size:13px;margin-bottom:3px">${h.name} (${h.en}) ${
                live
                  ? '<span style="color:#10B981;font-size:11px">● 实时开盘中</span>'
                  : '<span style="color:#94A3B8;font-size:11px">○ 当前休市</span>'
              }</div>
              <div style="color:#38BDF8;font-size:11px;font-family:monospace">${h.exchanges}</div>
              <div style="margin-top:4px;font-size:11.5px">${h.role}</div>
              <div style="margin-top:4px;color:#94A3B8;font-size:11px">点击查看完整经济体与定价权档案 →</div>
            </div>`;
          }
          if (d.flow) {
            const f: AtlasCapitalFlow = d.flow;
            return `<div style="max-width:290px;white-space:normal;line-height:1.5">
              <div style="font-weight:700;color:${f.color};margin-bottom:4px">${f.name}</div>
              <div style="font-size:11.5px">${f.desc}</div>
            </div>`;
          }
          if (d.commodity) {
            const c: AtlasCommodityNode = d.commodity;
            return `<div style="max-width:290px;white-space:normal;line-height:1.5">
              <div style="font-weight:700;color:${c.color};margin-bottom:4px">${c.name}</div>
              <div style="font-size:11.5px">${c.detail}</div>
              <div style="margin-top:4px;color:#94A3B8;font-size:11px">点击联动期货/大宗合约档案 →</div>
            </div>`;
          }
          if (d.tech) {
            const t: AtlasTechNode = d.tech;
            return `<div style="max-width:290px;white-space:normal;line-height:1.5">
              <div style="font-weight:700;color:${t.color};margin-bottom:4px">${t.name}</div>
              <div style="font-size:11.5px">${t.detail}</div>
            </div>`;
          }
          if (d.crisis) {
            const cr: AtlasCrisisEpicenter = d.crisis;
            return `<div style="max-width:290px;white-space:normal;line-height:1.5">
              <div style="font-weight:700;color:#EF4444;margin-bottom:4px">${cr.name}</div>
              <div style="font-family:monospace;font-size:11px;color:#F59E0B">极值：${cr.metrics}</div>
              <div style="margin-top:4px;color:#94A3B8;font-size:11px">点击直达第14表历史危机复盘 →</div>
            </div>`;
          }
          return `<div style="font-weight:600">${params.name}</div>`;
        },
      },
      geo: {
        map: 'world_fin',
        roam: isMobileView ? mobileRoamUnlocked : true,
        center: viewport.center,
        zoom: isMobileView && viewport.id === 'global' ? 1.08 : viewport.zoom,
        scaleLimit: { min: 1.0, max: 7.5 },
        itemStyle: {
          areaColor: landColor,
          borderColor: landBorder,
          borderWidth: 0.75,
        },
        emphasis: {
          label: { show: false },
          itemStyle: { areaColor: landHover },
        },
      },
      series,
    };
  }, [isDark, layer, atlas, hubLiveMap, viewport, isMobileView, mobileRoamUnlocked]);

  const handleMapClick = (params: any) => {
    const d = params?.data;
    if (!d) return;
    if (d.hub) {
      setSelected({ type: 'hub', data: d.hub });
    } else if (d.flow) {
      setSelected({ type: 'flow', data: d.flow });
    } else if (d.commodity) {
      setSelected({ type: 'commodity', data: d.commodity });
    } else if (d.tech) {
      setSelected({ type: 'tech', data: d.tech });
    } else if (d.crisis) {
      setSelected({ type: 'crisis', data: d.crisis });
    }
  };

  const openRelatedCode = (code: string) => {
    const hit = findItemByRelatedCode(code);
    if (hit) onSelectItem(hit);
  };

  const economyCategories = useMemo(() => {
    const cats = Array.from(new Set(economies.map((e) => e.category)));
    return ['全部', ...cats];
  }, [economies]);

  const filteredEconomies = useMemo(() => {
    if (economyRegionFilter === '全部') return economies;
    return economies.filter((e) => e.category === economyRegionFilter);
  }, [economies, economyRegionFilter]);

  const handleSelectEconomyCard = (ec: DataItem) => {
    const matchingHub = atlas.hubs.find((h) => h.economyCode === ec.code);
    if (matchingHub) {
      setSelected({ type: 'hub', data: matchingHub });
      setLayer('hubs');
      setViewport({
        id: 'focus_' + matchingHub.id,
        label: matchingHub.name,
        center: matchingHub.coord,
        zoom: 2.9,
      });
    } else {
      setSelected({ type: 'economy', data: ec });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderInspectorPanel = () => {
    if (selected.type === 'hub' || selected.type === 'economy') {
      const hub = selected.type === 'hub' ? selected.data : atlas.hubs.find((h) => h.economyCode === selected.data.code);
      const ec = selected.type === 'economy' ? selected.data : economyByCode[selected.data.economyCode];
      const live = hub ? hubLiveMap[hub.id] : false;

      return (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  <MapPin className="w-3 h-3" />
                  {hub ? `${hub.region}金融枢纽` : ec?.category}
                </span>
                {hub && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      live
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Radio className={`w-3 h-3 ${live ? 'animate-pulse' : ''}`} />
                    {live ? '当前开盘中' : '当前休市'}
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white leading-snug">
                {hub ? `${hub.name} · ${hub.en}` : ec?.name}
              </h3>
              {hub && (
                <p className="mt-0.5 font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
                  {hub.exchanges}
                </p>
              )}
            </div>
            {ec && (
              <button
                onClick={() => onSelectItem(ec)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-2.5 py-1.5 text-[11px] font-semibold text-white transition"
              >
                完整档案 <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>

          {hub && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-2.5 text-xs space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-100">{hub.role}</div>
              <div className="text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300">旗舰品种：</span>
                {hub.flagship}
              </div>
            </div>
          )}

          {ec && (
            <div className="space-y-2 text-xs">
              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-500 mb-0.5">
                  央行与货币定价锚
                </div>
                <div className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {ec.fields.central_bank}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500 mb-0.5">
                  全球战略定价权与咽喉
                </div>
                <div className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {ec.fields.strategic_chokepoint}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 mb-0.5">
                  必盯高频 KPI 与国内可投工具
                </div>
                <div className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {ec.fields.key_kpis}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-800 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {ec.fields.invest_tools}
                </div>
              </div>

              <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold text-rose-500 mb-0.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> 跨境制度暗坑与排雷
                </div>
                <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{ec.pitfall}</div>
              </div>
            </div>
          )}

          {(hub?.lookupCodes?.length || ec?.relatedCodes?.length) ? (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                一键穿透全库关联标的（打开详情抽屉）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...(hub?.lookupCodes || []), ...(ec?.relatedCodes || [])])).map((code) => (
                  <button
                    key={code}
                    onClick={() => openRelatedCode(code)}
                    className="rounded-md border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 px-2 py-1 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      );
    }

    if (selected.type === 'flow') {
      const f = selected.data;
      return (
        <div className="space-y-3">
          <div>
            <span
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-white"
              style={{ backgroundColor: f.color }}
            >
              <ArrowRightLeft className="w-3 h-3" /> 跨境核心资金大动脉
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white leading-snug">
              {f.name}
            </h3>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            {f.desc}
          </div>
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              切换查看全球 8 条跨境资金光流
            </div>
            <div className="space-y-1.5">
              {atlas.capitalFlows.map((item) => {
                const active = item.name === f.name;
                return (
                  <button
                    key={item.name}
                    onClick={() => setSelected({ type: 'flow', data: item })}
                    className={`w-full text-left rounded-lg border px-2.5 py-2 text-xs transition ${
                      active
                        ? 'border-blue-500 bg-blue-500/10 text-slate-900 dark:text-white font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500/40'
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-2"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (selected.type === 'commodity') {
      const c = selected.data;
      const isChoke = c.kind === 'chokepoint';
      return (
        <div className="space-y-3">
          <div>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                isChoke
                  ? 'bg-rose-500/15 text-rose-500'
                  : c.kind === 'consumer'
                  ? 'bg-sky-500/15 text-sky-500'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isChoke ? '▲ 全球地缘海上咽喉警戒' : c.kind === 'consumer' ? '◆ 全球大宗超级买家' : '● 全球核心战略矿仓/粮仓'}
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white leading-snug">
              {c.name}
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            {c.detail}
          </div>

          <button
            onClick={() => openRelatedCode(c.lookup)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow transition"
          >
            打开关联期货/大宗品种硬参数档案 ({c.lookup}) <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              6 大海上咽喉 & 核心资源节点速切
            </div>
            <div className="space-y-1">
              {atlas.commodityNodes.map((n) => (
                <button
                  key={n.name}
                  onClick={() => setSelected({ type: 'commodity', data: n })}
                  className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs transition flex items-center justify-between gap-2 ${
                    n.name === c.name
                      ? 'border-amber-500 bg-amber-500/10 font-semibold text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  <span className="truncate">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1.5"
                      style={{ backgroundColor: n.color }}
                    />
                    {n.name}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{n.lookup}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (selected.type === 'tech') {
      const t = selected.data;
      return (
        <div className="space-y-3">
          <div>
            <span
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-white"
              style={{ backgroundColor: t.color }}
            >
              <Cpu className="w-3 h-3" /> 全球 AI 与半导体地球村闭环
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white leading-snug">
              {t.name}
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            {t.detail}
          </div>

          <button
            onClick={() => openRelatedCode(t.lookup)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs font-bold text-white shadow transition"
          >
            打开对应代表指数 / ETF 深度档案 ({t.lookup}) <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              AI 芯片制造 6 大核心卡脖子环节
            </div>
            <div className="space-y-1.5">
              {atlas.techNodes.map((n, idx) => (
                <button
                  key={n.name}
                  onClick={() => setSelected({ type: 'tech', data: n })}
                  className={`w-full text-left rounded-lg border px-2.5 py-2 text-xs transition ${
                    n.name === t.name
                      ? 'border-purple-500 bg-purple-500/10 font-semibold text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-purple-500/40'
                  }`}
                >
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-white mr-2"
                    style={{ backgroundColor: n.color }}
                  >
                    {idx + 1}
                  </span>
                  {n.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    const cr = selected.data;
    return (
      <div className="space-y-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-500">
            <Flame className="w-3 h-3" /> 历史极端冲击地理震中 · {cr.year}
          </span>
          <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white leading-snug">
            {cr.name}
          </h3>
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500 mb-1">
            历史极值数据快照
          </div>
          <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
            {cr.metrics}
          </div>
        </div>

        <button
          onClick={() => openRelatedCode(cr.lookup)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow transition"
        >
          穿透调阅第14表《金融史极端危机复盘》档案 <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            全部 10 大地理危机震中速切
          </div>
          <div className="space-y-1">
            {atlas.crisisEpicenters.map((item) => (
              <button
                key={item.name}
                onClick={() => setSelected({ type: 'crisis', data: item })}
                className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs transition ${
                  item.name === cr.name
                    ? 'border-rose-500 bg-rose-500/10 font-semibold text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-rose-500/40'
                }`}
              >
                <span className="font-mono text-[10px] font-bold text-rose-500 mr-1.5">
                  [{item.year}]
                </span>
                {item.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* 顶部全球作战地图指挥横幅 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1426] via-[#0F2140] to-[#0B172A] p-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/20 border border-sky-400/30 px-3 py-0.5 text-[11px] font-semibold text-sky-300 mb-2">
              <Globe2 className="w-3.5 h-3.5" />
              Global Financial & Resource Atlas · 离线高精度矢量地图 + 5大作战图层
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              全球金融枢纽、跨境资金流与战略资源作战地图
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-3xl">
              从全球地理视角建立真正的大局观：一眼看穿 20 大金融枢纽实时开盘脉冲、美元与日元套息资金光流、全球铁矿/铜/原油/粮仓与 6 大海上咽喉，以及 AI 芯片供应链地球村闭环。
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-300">实时开盘枢纽</div>
              <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
                {liveHubCount}
                <span className="text-xs text-slate-400"> / {atlas.hubs.length}</span>
              </div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-300">深度经济体档案</div>
              <div className="font-mono text-xl font-bold text-sky-400 tabular-nums">
                {economies.length}
                <span className="text-xs text-slate-400"> 国/区</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 大作战图层战术切换栏（移动端单行丝滑横滑不占屏，桌面 5 列并排） */}
      <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
        {LAYER_TABS.map((t) => {
          const active = layer === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSwitchLayer(t.id)}
              className={`shrink-0 w-[148px] sm:w-auto group rounded-xl border p-2.5 sm:p-3 text-left transition-all ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white shadow-md'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-blue-500/50'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2">
                <t.icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : t.badgeColor}`} />
                <span className="text-xs font-bold truncate">{t.label}</span>
              </div>
              <div
                className={`mt-1 text-[10px] sm:text-[10.5px] leading-snug line-clamp-1 ${
                  active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.shortDesc}
              </div>
            </button>
          );
        })}
      </div>

      {/* 地图主画布 + 右侧实时作战档案面板 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* 左侧 8 列：离线矢量世界作战地图 */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] overflow-hidden shadow-sm flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0A101D]">
            <div className="flex items-center gap-2 text-xs">
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {LAYER_TABS.find((t) => t.id === layer)?.label}
              </span>
              <span className="hidden sm:inline text-[11px] text-slate-400">
                · 支持鼠标滚轮缩放、拖拽漫游与点击任意节点/光流穿透详情
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              {isMobileView && (
                <button
                  onClick={() => setMobileRoamUnlocked((v) => !v)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    mobileRoamUnlocked
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {mobileRoamUnlocked ? '手势缩放已开' : '解锁缩放拖拽'}
                </button>
              )}
              {VIEWPORTS.map((vp) => (
                <button
                  key={vp.id}
                  onClick={() => setViewport(vp)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    viewport.id === vp.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500/60'
                  }`}
                >
                  {vp.id === 'global' ? <RotateCcw className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                  {vp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 min-h-[310px] md:min-h-[500px]">
            <EChartBox option={mapOption} height={isMobileView ? 310 : 515} onChartClick={handleMapClick} />
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0A101D] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {layer === 'hubs' && (
              <>
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    绿色脉冲 = 当前正在开盘交易
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                    天蓝圆点 = 当前休市（按本机北京时间+北美夏冬令时自动切换）
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {['hub_ny', 'hub_lon', 'hub_sh', 'hub_hk', 'hub_tyo', 'hub_sg'].map((hid) => {
                    const h = atlas.hubs.find((x) => x.id === hid);
                    if (!h) return null;
                    return (
                      <button
                        key={hid}
                        onClick={() => setSelected({ type: 'hub', data: h })}
                        className="rounded bg-slate-200/80 dark:bg-slate-800 hover:bg-blue-500 hover:text-white px-2 py-0.5 text-[10.5px] font-medium text-slate-700 dark:text-slate-300 transition"
                      >
                        {h.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {layer === 'flows' && (
              <div className="text-slate-500 dark:text-slate-400">
                动态光流方向指示宏观利率与跨境资金的【第一顺位定价传导方向】——记住“美元利率管分母，日元套息管杠杆，中国社融管商品需求”！
              </div>
            )}
            {layer === 'commodities' && (
              <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="text-rose-500 font-bold">▲</span> 6大海上咽喉红色警戒
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 全球战略矿产/粮油产区
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="text-sky-400 font-bold">◆</span> 中国沿海45港第一实体终点站
                </span>
              </div>
            )}
            {layer === 'tech' && (
              <div className="text-slate-500 dark:text-slate-400">
                AI 芯片是全地球高度分工的精密闭环：硅谷出架构与CapEx → 荷兰出EUV光刻机 → 日韩出材料与HBM → 中国台湾台积电CoWoS合体 → 中国大陆800G光模块互联！
              </div>
            )}
            {layer === 'crisis' && (
              <div className="text-slate-500 dark:text-slate-400">
                红色震中标注了 1987~2025 全球金融史 10 大地理暴风眼，点击震中可直达第 14 张危机复盘表查看当年真实极值数据。
              </div>
            )}
          </div>
        </div>

        {/* 右侧 4 列：实时作战解剖档案面板（固定与地图齐高内部滚动） */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm flex flex-col xl:max-h-[606px]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Compass className="w-4 h-4 text-blue-500" />
              实时作战解剖档案侧板
            </div>
            <span className="text-[10px] font-mono text-slate-400">点击地图任意节点联动</span>
          </div>
          <div className="flex-1 overflow-y-auto pr-1">{renderInspectorPanel()}</div>
        </div>
      </div>

      {/* 下方联动矩阵：全球 20 大经济体全景解剖卡片墙（直接映射第 16 张专题表） */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                全球 20 大经济体与金融/资源枢纽全景档案墙（第 16 专题表联动）
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              点击任意卡片即可在上方地图即时飞抵定位并载入完整解剖面板；也可点击「完整档案」打开全库详情抽屉进行掌握打卡与对比
            </p>
          </div>
          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
            {economyCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setEconomyRegionFilter(cat)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  economyRegionFilter === cat
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {filteredEconomies.map((ec) => {
            const isSelected =
              (selected.type === 'economy' && selected.data.uid === ec.uid) ||
              (selected.type === 'hub' && selected.data.economyCode === ec.code);
            return (
              <div
                key={ec.uid}
                onClick={() => handleSelectEconomyCard(ec)}
                className={`group cursor-pointer rounded-xl border p-3.5 transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-sky-500 bg-sky-500/5 ring-1 ring-sky-500/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#090F1C] hover:border-sky-500/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                      {ec.category}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(ec);
                      }}
                      className="text-[10.5px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      完整档案 <ExternalLink className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-sky-500 transition-colors leading-snug">
                    {ec.name}
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] text-cyan-600 dark:text-cyan-400 truncate">
                    {ec.code}
                  </div>
                  <p className="mt-2 text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {ec.fields.strategic_chokepoint}
                  </p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap gap-1">
                  {ec.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
