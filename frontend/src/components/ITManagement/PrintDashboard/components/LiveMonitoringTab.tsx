import { useEffect, useState, useCallback } from "react";
import { Wifi, WifiOff, RefreshCw, Settings, AlertTriangle, CheckCircle, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson, API, authFetch } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { LiveStatus, Printer, Department, SnmpForm } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

export function LiveMonitoringTab({ printers, refreshKey }: Props) {
  const { t } = useLang();
  const [liveData, setLiveData] = useState<LiveStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [snmpModal, setSnmpModal] = useState<Printer | null>(null);
  const [snmpForm, setSnmpForm] = useState<SnmpForm>({ community: "public", snmp_version: "v2c", snmp_port: 161, ipp_enabled: false, ipp_port: 631 });
  const [testing, setTesting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchJson<LiveStatus[]>("/monitoring/live-status");
      setLiveData(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  // Auto-refresh every 30s
  useEffect(() => {
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const livePrinterIds = new Set(liveData.map(p => Number(p.printer_id || p.id)));
  const unmonitored = printers.filter(p => p.status === "active" && !livePrinterIds.has(Number(p.id)));

  const forcePoll = async () => {
    setPolling(true);
    try {
      await fetchJson("/monitoring/force-poll", { method: "POST" });
      toast.success("بدأ الفحص الفوري — سيُحدَّث خلال ثوانٍ");
      setTimeout(load, 4000);
    } catch (e: any) {
      toast.error(e.message || "فشل تشغيل الفحص");
    } finally {
      setPolling(false);
    }
  };

  // Summary counts
  const onlineCount  = liveData.filter(p => p.reachable && p.status !== "offline").length;
  const offlineCount = liveData.filter(p => !p.reachable || p.status === "offline").length;
  const warnCount    = liveData.filter(p => p.error_code || p.status?.toLowerCase().includes("warn")).length;

  const openSnmp = (printer: Printer) => {
    setSnmpModal(printer);
    // Try to find existing config from liveData
    const existing = liveData.find(l => Number(l.printer_id) === Number(printer.id));
    setSnmpForm({
      community: existing?.community || "public",
      snmp_version: existing?.snmp_version || "v2c",
      snmp_port: existing?.snmp_port || 161,
      ipp_enabled: existing?.ipp_enabled || false,
      ipp_port: existing?.ipp_port || 631,
    });
  };

  const saveSnmp = async () => {
    if (!snmpModal) return;
    try {
      await fetchJson(`/monitoring/snmp-config`, {
        method: "POST",
        body: JSON.stringify({ printer_id: snmpModal.id, ...snmpForm }),
      });
      toast.success(t("print.snmp_saved"));
      setSnmpModal(null);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const testSnmp = async () => {
    if (!snmpModal) return;
    setTesting(true);
    try {
      const res = await fetchJson<any>(`/monitoring/snmp-test`, {
        method: "POST",
        body: JSON.stringify({ printer_id: snmpModal.id, ip_address: snmpModal.ip_address, ...snmpForm }),
      });
      if (res.snmp?.success || res.ipp?.success) {
        toast.success(t("print.snmp_ok"));
      } else {
        toast.error(t("print.snmp_failed"));
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setTesting(false); }
  };

  const statusColor = (s: string) => {
    if (!s) return "bg-slate-400";
    const lower = s.toLowerCase();
    if (lower === "idle" || lower === "online" || lower === "printing") return "bg-emerald-500";
    if (lower.includes("warning") || lower.includes("low")) return "bg-amber-500";
    return "bg-red-500";
  };

  const tonerColor = (key: string) => {
    const k = key.toLowerCase();
    if (k.includes("cyan")) return "bg-cyan-500";
    if (k.includes("magenta") || k.includes("pink")) return "bg-pink-500";
    if (k.includes("yellow")) return "bg-yellow-500";
    return "bg-slate-600 dark:bg-slate-400";
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* ── Summary + Toolbar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3 flex-wrap">
          {[
            { label: "مراقَبة", value: liveData.length, color: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200" },
            { label: "Online", value: onlineCount,  color: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
            { label: "Offline", value: offlineCount, color: "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400" },
            { label: "تحذير", value: warnCount, color: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400" },
          ].map(kpi => (
            <div key={kpi.label} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${kpi.color}`}>
              <span className="font-bold text-base">{kpi.value}</span>
              <span className="opacity-70 text-xs">{kpi.label}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> تحديث
          </button>
          <button onClick={forcePoll} disabled={polling} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-60">
            <Zap className={`w-3.5 h-3.5 ${polling ? 'animate-pulse' : ''}`} />
            {polling ? 'جارٍ الفحص...' : 'فحص فوري'}
          </button>
        </div>
      </div>

      {/* Live Cards grid */}
      {liveData.length === 0 ? (
        <div className="text-center py-16">
          <WifiOff className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-slate-500 dark:text-slate-400">{t("print.no_live_data")}</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">{t("print.no_live_hint")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {liveData.map(p => (
            <div key={p.printer_id || p.id} className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-5 shadow-sm hover:shadow-md transition-all">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{p.ip_address} — {p.department_name || "—"}</p>
                </div>
                <div className="flex items-center gap-1.5 ml-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${statusColor(p.status)} ring-2 ring-white dark:ring-slate-900`} />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 capitalize">{p.status || "unknown"}</span>
                </div>
              </div>

              {/* Error */}
              {p.error_code && (
                <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{p.error_code}</span>
                </div>
              )}

              {/* Toner Levels */}
              {p.toner_levels && (Array.isArray(p.toner_levels) ? p.toner_levels.length > 0 : Object.keys(p.toner_levels).length > 0) ? (
                <div className="space-y-2.5">
                  {(Array.isArray(p.toner_levels)
                    ? p.toner_levels.map((s: any, i: number) => ({ color: s.color || s.description || "unknown", pct: s.level_pct ?? s.percent ?? 0, known: s.level_known !== false, key: `${s.color}-${i}` }))
                    : Object.entries(p.toner_levels).map(([key, val]: [string, any]) => ({ color: key, pct: typeof val === "object" ? (val.level_pct ?? val.percent ?? 0) : val, known: typeof val === "object" ? val.level_known !== false : true, key }))
                  ).map((item) => {
                    const isUnknown = !item.known && item.pct === -2;
                    const displayPct = isUnknown ? 100 : Math.max(item.pct, 0);
                    return (
                    <div key={item.key} className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-14 truncate capitalize">{item.color.replace(/^toner_?/i, "").replace(/_/g, " ") || item.color}</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700/50 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${isUnknown ? "bg-blue-400/60" : displayPct < 15 ? "bg-red-500 animate-pulse" : displayPct < 30 ? "bg-amber-500" : tonerColor(item.color)}`}
                          style={{ width: `${Math.min(displayPct, 100)}%` }}
                        />
                      </div>
                      <span className={`text-xs font-semibold w-10 text-right ${isUnknown ? "text-blue-500" : displayPct < 15 ? "text-red-500" : displayPct < 30 ? "text-amber-500" : "text-slate-600 dark:text-slate-300"}`}>
                        {isUnknown ? "OK" : `${displayPct}%`}
                      </span>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">{t("print.no_toner_data")}</p>
              )}

              {/* Polled at */}
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-4">
                {t("print.last_polled")} {p.polled_at ? new Date(p.polled_at).toLocaleTimeString() : "—"}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Unmonitored Printers */}
      {unmonitored.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.unmonitored_printers")} ({unmonitored.length})</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t("print.unmonitored_desc")}</p>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {unmonitored.map(p => (
              <div key={p.id} className="flex items-center justify-between px-6 py-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.ip_address || t("print.no_ip")} — {p.department_name || "—"}</p>
                </div>
                <button onClick={() => openSnmp(p)} disabled={!p.ip_address}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-medium hover:bg-blue-100 dark:hover:bg-blue-500/20 transition disabled:opacity-40">
                  <Settings className="w-3.5 h-3.5" /> {t("print.configure_snmp")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SNMP Config Modal */}
      {snmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setSnmpModal(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{t("print.snmp_settings")}</h3>
            <p className="text-sm text-slate-500 mb-5">{snmpModal.name} — {snmpModal.ip_address}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.community_string")}</label>
                <input value={snmpForm.community} onChange={e => setSnmpForm({...snmpForm, community: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.snmp_version_label")}</label>
                  <select value={snmpForm.snmp_version} onChange={e => setSnmpForm({...snmpForm, snmp_version: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="v1">v1</option><option value="v2c">v2c</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.snmp_port_label")}</label>
                  <input type="number" value={snmpForm.snmp_port} onChange={e => setSnmpForm({...snmpForm, snmp_port: Number(e.target.value)})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={snmpForm.ipp_enabled} onChange={e => setSnmpForm({...snmpForm, ipp_enabled: e.target.checked})} className="rounded" />
                <label className="text-sm text-slate-700 dark:text-slate-300">{t("print.ipp_enabled")}</label>
              </div>
              {snmpForm.ipp_enabled && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.ipp_port_label")}</label>
                  <input type="number" value={snmpForm.ipp_port} onChange={e => setSnmpForm({...snmpForm, ipp_port: Number(e.target.value)})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={testSnmp} disabled={testing}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition disabled:opacity-50">
                {testing ? t("print.testing_str") : t("print.test_connection")}
              </button>
              <button onClick={() => setSnmpModal(null)} className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
              <button onClick={saveSnmp} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">{t("print.save")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
