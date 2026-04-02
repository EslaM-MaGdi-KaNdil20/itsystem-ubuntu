import { useEffect, useState, useCallback } from "react";
import { Layers, Plus, Edit2, Trash2, X, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { Supply, Printer, Department } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

const emptySupply = (): Partial<Supply> => ({
  printer_id: 0, supply_type: "toner", color_name: "", current_level: 100,
  max_capacity: 100, status: "ok", ordered_at: "", received_at: "",
});

export function SuppliesTab({ printers, refreshKey, onDataChange }: Props) {
  const { t } = useLang();
  const [list, setList] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Supply | null>(null);
  const [form, setForm] = useState<Partial<Supply>>(emptySupply());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson<Supply[]>("/supplies/all");
      setList(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const openAdd = () => { setEditing(null); setForm(emptySupply()); setModal(true); };
  const openEdit = (s: Supply) => {
    setEditing(s);
    setForm({
      ...emptySupply(), ...s,
      ordered_at: s.ordered_at ? String(s.ordered_at).slice(0, 10) : "",
      received_at: s.received_at ? String(s.received_at).slice(0, 10) : "",
    });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.printer_id) { toast.error(t("print.select_printer_error")); return; }
    try {
      const payload = { ...form, printer_id: Number(form.printer_id), current_level: Number(form.current_level), max_capacity: Number(form.max_capacity) };
      if (editing) {
        await fetchJson(`/supplies/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success(t("print.supply_updated"));
      } else {
        await fetchJson("/supplies", { method: "POST", body: JSON.stringify(payload) });
        toast.success(t("print.supply_created"));
      }
      setModal(false);
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("print.confirm_delete_supply"))) return;
    try {
      await fetchJson(`/supplies/${id}`, { method: "DELETE" });
      toast.success(t("print.supply_deleted"));
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const F = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  const levelColor = (pct: number) => {
    if (pct <= 10) return "bg-red-500";
    if (pct <= 25) return "bg-amber-500";
    return "bg-emerald-500";
  };

  const statusBadge = (s: string) => {
    if (s === "ok") return "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    if (s === "low") return "bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400";
    if (s === "critical") return "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400";
    return "bg-slate-100 dark:bg-slate-500/10 text-slate-600 dark:text-slate-400";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.supplies_title")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.supplies_subtitle")}</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
          <Plus className="w-4 h-4" /> {t("print.add_supply")}
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>
        ) : list.length === 0 ? (
          <div className="text-center py-16">
            <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">{t("print.no_supplies")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.printer"), t("print.type"), t("print.color"),
                    t("print.level"), t("print.status"),
                    t("print.ordered"), t("print.received"), t("print.actions"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {list.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-white">{s.printer_name || `#${s.printer_id}`}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 capitalize">{s.supply_type}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{s.color_name || "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700/50 overflow-hidden">
                          <div className={`h-full rounded-full ${levelColor(s.level_percent)}`} style={{ width: `${s.level_percent}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 w-10 text-right">{s.level_percent}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${statusBadge(s.status)}`}>{s.status}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{s.ordered_at ? new Date(s.ordered_at).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{s.received_at ? new Date(s.received_at).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 transition"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{editing ? t("print.edit_supply") : t("print.add_supply")}</h3>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.printer")} *</label>
                <select value={form.printer_id || ""} onChange={e => F("printer_id", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                  <option value="">{t("print.select_printer")}...</option>
                  {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.supply_type")}</label>
                  <select value={form.supply_type || "toner"} onChange={e => F("supply_type", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="toner">{t("print.toner")}</option>
                    <option value="ink">{t("print.ink")}</option>
                    <option value="drum">{t("print.drum")}</option>
                    <option value="paper">{t("print.paper")}</option>
                    <option value="other">{t("print.other")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.color")}</label>
                  <input value={form.color_name || ""} onChange={e => F("color_name", e.target.value)} placeholder={t("print.color_hint")}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.current_level")}</label>
                  <input type="number" value={form.current_level || ""} onChange={e => F("current_level", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.max_capacity")}</label>
                  <input type="number" value={form.max_capacity || ""} onChange={e => F("max_capacity", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.status")}</label>
                  <select value={form.status || "ok"} onChange={e => F("status", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="ok">{t("print.supply_ok")}</option>
                    <option value="low">{t("print.supply_low")}</option>
                    <option value="critical">{t("print.supply_critical")}</option>
                    <option value="empty">{t("print.supply_empty")}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.ordered_at")}</label>
                  <input type="date" value={form.ordered_at || ""} onChange={e => F("ordered_at", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.received_at")}</label>
                  <input type="date" value={form.received_at || ""} onChange={e => F("received_at", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
              <button onClick={handleSave} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
                {editing ? t("print.update") : t("print.create")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
