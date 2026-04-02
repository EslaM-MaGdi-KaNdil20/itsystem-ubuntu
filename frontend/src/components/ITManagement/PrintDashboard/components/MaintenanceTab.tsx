import { useEffect, useState, useCallback } from "react";
import { Wrench, Plus, CheckCircle, AlertTriangle, Clock, X, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import { API_URL } from "../../../../utils/api";
import type { MaintenanceSchedule, Printer, Department } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

interface Vendor { id: number; name: string; }

const emptySchedule = (): Partial<MaintenanceSchedule> => ({
  printer_id: 0, schedule_type: "preventive", interval_days: 90,
  interval_pages: 0, next_due: "", vendor_id: 0, notes: "",
});

export function MaintenanceTab({ printers, refreshKey }: Props) {
  const { t } = useLang();
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([]);
  const [due, setDue] = useState<MaintenanceSchedule[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Partial<MaintenanceSchedule>>(emptySchedule());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, d, v] = await Promise.all([
        fetchJson<MaintenanceSchedule[]>("/maintenance-schedules"),
        fetchJson<MaintenanceSchedule[]>("/maintenance-schedules/due"),
        fetch(`${API_URL}/vendors`, { credentials: "include" }).then(r => r.json()).catch(() => []),
      ]);
      setSchedules(Array.isArray(s) ? s : []);
      setDue(Array.isArray(d) ? d : []);
      setVendors(Array.isArray(v) ? v : (v as any)?.data ?? []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const handleSave = async () => {
    if (!form.printer_id) { toast.error(t("print.select_printer_error")); return; }
    try {
      await fetchJson("/maintenance-schedules", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          printer_id: Number(form.printer_id),
          interval_days: Number(form.interval_days) || 0,
          interval_pages: Number(form.interval_pages) || 0,
          vendor_id: form.vendor_id ? Number(form.vendor_id) : null,
        }),
      });
      toast.success(t("print.schedule_saved"));
      setModal(false);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleComplete = async (id: number) => {
    try {
      await fetchJson(`/maintenance-schedules/${id}/complete`, { method: "POST" });
      toast.success(t("print.maint_marked_complete"));
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("print.confirm_delete_schedule"))) return;
    try {
      await fetchJson(`/maintenance-schedules/${id}`, { method: "DELETE" });
      toast.success(t("print.schedule_deleted"));
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const F = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  if (loading) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.maint_schedules_title")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.maint_desc")}</p>
        </div>
        <button onClick={() => { setForm(emptySchedule()); setModal(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
          <Plus className="w-4 h-4" /> {t("print.add_schedule")}
        </button>
      </div>

      {/* Due / Overdue Alert */}
      {due.length > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-5">
          <h4 className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5" /> {t("print.due_overdue")} ({due.length})
          </h4>
          <div className="space-y-2">
            {due.map(d => (
              <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-800/60">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{d.printer_name}</p>
                  <p className="text-xs text-slate-500 capitalize">{d.schedule_type} — {t("print.due_date")}: {d.next_due ? new Date(d.next_due).toLocaleDateString() : "—"}</p>
                </div>
                <button onClick={() => handleComplete(d.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition">
                  <CheckCircle className="w-3.5 h-3.5" /> {t("print.complete")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedules Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {schedules.length === 0 ? (
          <div className="text-center py-16">
            <Wrench className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">{t("print.no_schedules")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.printer"), t("print.type"), t("print.interval"),
                    t("print.last_performed"), t("print.next_due"),
                    t("print.vendor"), t("print.actions"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {schedules.map(s => {
                  const overdue = s.next_due && new Date(s.next_due) < new Date();
                  return (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                      <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-white">{s.printer_name}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 capitalize">{s.schedule_type}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                        {s.interval_days ? `${s.interval_days} ${t("print.days")}` : ""}{s.interval_pages ? ` / ${s.interval_pages} ${t("print.pages")}` : ""}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{s.last_performed_at ? new Date(s.last_performed_at).toLocaleDateString() : t("print.never")}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-medium ${overdue ? "text-red-500" : "text-slate-600 dark:text-slate-300"}`}>
                          {s.next_due ? new Date(s.next_due).toLocaleDateString() : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{s.vendor_name || "—"}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleComplete(s.id)} className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-600 transition" title={t("print.complete")}>
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.add_maint_schedule")}</h3>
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
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.type")}</label>
                  <select value={form.schedule_type || "preventive"} onChange={e => F("schedule_type", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="preventive">{t("print.preventive")}</option>
                    <option value="corrective">{t("print.corrective")}</option>
                    <option value="cleaning">{t("print.cleaning")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.vendor")}</label>
                  <select value={form.vendor_id || ""} onChange={e => F("vendor_id", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="">{t("print.none")}</option>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.interval_days")}</label>
                  <input type="number" value={form.interval_days || ""} onChange={e => F("interval_days", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.next_due_date")}</label>
                  <input type="date" value={form.next_due || ""} onChange={e => F("next_due", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.notes")}</label>
                <textarea value={form.notes || ""} onChange={e => F("notes", e.target.value)} rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
              <button onClick={handleSave} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">{t("print.save")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
