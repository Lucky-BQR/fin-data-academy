import React, { useState, useEffect, useMemo } from 'react';
import { Clock, CalendarClock } from 'lucide-react';

interface MarketSession {
  name: string;
  tag: string;
  color: string;
  // 按北京时间(UTC+8) 0-24小时表达的交易窗口段 [startHour, endHour]
  windows: [number, number][];
  note: string;
}

/** 判断指定公历日期是否处于北美夏令时 (3月第2周日 ~ 11月第1周日) */
function isUsDst(date: Date): boolean {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  if (m > 3 && m < 11) return true;
  if (m < 3 || m > 11) return false;
  // 简易精确计算 3月第2个周日与11月第1个周日
  const nthSunday = (monthIndex: number, n: number) => {
    const d = new Date(y, monthIndex, 1);
    const offset = (7 - d.getDay()) % 7;
    return 1 + offset + (n - 1) * 7;
  };
  if (m === 3) return date.getDate() >= nthSunday(2, 2);
  return date.getDate() < nthSunday(10, 1);
}

/** 计算指定年月第 N 个星期几（weekday: 0=周日 .. 5=周五）的 Date */
function getNthWeekdayOfMonth(year: number, monthIndex: number, weekday: number, nth: number): Date {
  const first = new Date(year, monthIndex, 1);
  const diff = (weekday - first.getDay() + 7) % 7;
  return new Date(year, monthIndex, 1 + diff + (nth - 1) * 7);
}

function daysUntilNextEvent(now: Date, weekday: number, nth: number, quarterOnly = false): { dateStr: string; days: number } {
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let offset = 0; offset < 6; offset++) {
    const dt = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const m = dt.getMonth() + 1;
    if (quarterOnly && ![3, 6, 9, 12].includes(m)) continue;
    const target = getNthWeekdayOfMonth(dt.getFullYear(), dt.getMonth(), weekday, nth);
    const diffDays = Math.round((target.getTime() - todayMidnight.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays >= 0) {
      return {
        dateStr: `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`,
        days: diffDays,
      };
    }
  }
  return { dateStr: '--', days: 0 };
}

export const GlobalMarketClock: React.FC = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const dst = isUsDst(now);
  const dayOfWeek = now.getDay(); // 0=日, 6=六
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const currentHour = now.getHours() + now.getMinutes() / 60;

  const sessions: MarketSession[] = useMemo(
    () => [
      {
        name: '日韩亚太早盘 (TSE/KRX)',
        tag: '08:00-14:30',
        color: '#8B5CF6',
        windows: [[8, 10.5], [11.5, 14.5]],
        note: '日股2024年底起延长至14:30',
      },
      {
        name: '中国A股 & 中金所股指',
        tag: '09:30-15:00',
        color: '#EF4444',
        windows: [[9.5, 11.5], [13, 15]],
        note: '国债期货T/TL至15:15',
      },
      {
        name: '香港港股 & 恒指夜期',
        tag: '09:30-16:00 / 夜至03:00',
        color: '#EC4899',
        windows: [[0, 3], [9.5, 12], [13, 16], [17.25, 24]],
        note: '台风黑雨不停市',
      },
      {
        name: '国内商品期货 (日盘+三档夜盘)',
        tag: '09-15 / 21-02:30',
        color: '#F59E0B',
        windows: [[0, 2.5], [9, 11.5], [13.5, 15], [21, 24]],
        note: '黑化农23:00 | 有色01:00 | 金银油02:30',
      },
      {
        name: '欧洲核心股市 (伦/法/德)',
        tag: dst ? '15:00-23:30 (夏)' : '16:00-00:30 (冬)',
        color: '#06B6D4',
        windows: dst ? [[15, 23.5]] : [[0, 0.5], [16, 24]],
        note: '衔接A股尾盘与美股早盘',
      },
      {
        name: `美国正盘 (NYSE/NASDAQ ${dst ? '夏令时' : '冬令时'})`,
        tag: dst ? '21:30-04:00' : '22:30-05:00',
        color: '#3B82F6',
        windows: dst ? [[0, 4], [21.5, 24]] : [[0, 5], [22.5, 24]],
        note: '标普/纳指核心定价时段',
      },
      {
        name: 'SGX富时A50 & CME 23小时期货',
        tag: '几乎全天候覆盖',
        color: '#10B981',
        windows: [[0, 5.25], [6, 24]],
        note: '周一06:00跳空定价全球风险',
      },
    ],
    [dst]
  );

  const isSessionOpen = (s: MarketSession) => {
    if (isWeekend) return false;
    return s.windows.some(([a, b]) => currentHour >= a && currentHour < b);
  };

  const cffexDelivery = useMemo(() => daysUntilNextEvent(now, 5, 3, false), [now]);
  const etfOptionExpiry = useMemo(() => daysUntilNextEvent(now, 3, 4, false), [now]);
  const quadWitching = useMemo(() => daysUntilNextEvent(now, 5, 3, true), [now]);

  const bjTimeStr = now.toLocaleTimeString('zh-CN', { hour12: false });

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            全球 24 小时跨市场实时交易时间钟（北京时间 UTC+8 轴）
          </h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-blue-600 dark:text-blue-400 font-bold tabular-nums">
            北京 {bjTimeStr}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            北美当前：{dst ? '夏令时 (EDT)' : '冬令时 (EST)'}
          </span>
        </div>
      </div>

      {/* 24 小时时间轴甘特视图 */}
      <div className="space-y-2 relative">
        {/* 刻度标尺 */}
        <div className="grid grid-cols-12 text-[10px] font-mono text-slate-400 pl-0 md:pl-52">
          {[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((h) => (
            <span key={h}>{String(h).padStart(2, '0')}h</span>
          ))}
        </div>

        <div className="space-y-2">
          {sessions.map((s) => {
            const open = isSessionOpen(s);
            return (
              <div key={s.name} className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3">
                <div className="md:w-48 shrink-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        open ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {s.name}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                      open
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {open ? '开盘' : '休市'}
                  </span>
                </div>

                {/* 24h 轨道 */}
                <div className="relative h-5 flex-1 rounded-md bg-slate-100 dark:bg-[#080D18] border border-slate-200/70 dark:border-slate-800/80 overflow-hidden">
                  {s.windows.map(([start, end], idx) => (
                    <div
                      key={idx}
                      className="absolute top-0.5 bottom-0.5 rounded-sm opacity-85"
                      style={{
                        left: `${(start / 24) * 100}%`,
                        width: `${((end - start) / 24) * 100}%`,
                        backgroundColor: s.color,
                      }}
                      title={`${s.name}: ${s.tag} (${s.note})`}
                    />
                  ))}
                  {/* 当前时刻实时红线指针 */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10 shadow-[0_0_6px_#f43f5e]"
                    style={{ left: `${(currentHour / 24) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 衍生品关键交割日自动倒计时条 */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            title: '中金所股指期货/期权交割日 (第3周五)',
            date: cffexDelivery.dateStr,
            days: cffexDelivery.days,
            color: 'text-orange-500',
          },
          {
            title: '沪深 ETF 期权到期日 (第4周三)',
            date: etfOptionExpiry.dateStr,
            days: etfOptionExpiry.days,
            color: 'text-purple-500',
          },
          {
            title: '美股季月“四巫日”到期 (3/6/9/12第3周五)',
            date: quadWitching.dateStr,
            days: quadWitching.days,
            color: 'text-blue-500',
          },
        ].map((ev) => (
          <div
            key={ev.title}
            className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] px-3 py-2"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate flex items-center gap-1">
                <CalendarClock className="w-3 h-3 shrink-0 text-slate-400" />
                <span className="truncate">{ev.title}</span>
              </div>
              <div className="font-mono text-[10px] text-slate-400 mt-0.5">{ev.date}</div>
            </div>
            <div className={`font-mono text-sm font-bold shrink-0 ml-2 tabular-nums ${ev.color}`}>
              {ev.days === 0 ? '就在今日!' : `${ev.days} 天`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
