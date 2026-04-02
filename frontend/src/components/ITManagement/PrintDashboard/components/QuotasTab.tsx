import { useEffect, useState, useCallback } from "react";
import { Filter, Plus, Edit2, Trash2, X, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { Quota, Printer, Department } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

const emptyQuota = (): Partial<Quota> => ({
  department_id: undefined, employee_id: undefined,
  quota_type: "monthly_pages", limit_value: 1000, current_usage: 0, period_start: "",
});

export function QuotasTab({ departments, refreshKey, onDataChange }: Props) {
  const { t } = useLang();
  const [list, setList] = useState<Quota[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Quota | null>(null);
  const [form, setForm] = useState<Partial<Quota>>(emptyQuota());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson<Quota[]>("/quotas/all");
      setList(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const openAdd = () => { setEditing(null); setForm(emptyQuota()); setModal(true); };
  const openEdit = (q: Quota) => {
    setEditing(q);
    setForm({ ...emptyQuota(), ...q, period_start: q.period_start ? String(q.period_start).slice(0, 10) : "" });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.department_id && !form.employee_id) { toast.error(t("print.select_dept_or_employee")); return; }
    try {
      const payload = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        employee_id: form.employee_id ? Number(form.employee_id) : null,
        limit_value: Number(form.limit_value),
        current_usage: Number(form.current_usage) || 0,
      };
      if (editing) {
        await fetchJson(`/quotas/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success(t("print.quota_updated"));
      } else {
        await fetchJson("/quotas", { method: "POST", body: JSON.stringify(payload) });
        toast.success(t("print.quota_created"));
      }
      setModal(false);
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("print.confirm_delete_quota"))) return;
    try {
      await fetchJson(`/quotas/${id}`, { method: "DELETE" });
      toast.success(t("print.quota_deleted"));
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const F = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  const usagePercent = (q: Quota) => q.limit_value > 0 ? Math.min((q.current_usage / q.limit_value) * 100, 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.quotas_title")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.quotas_subtitle")}</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
          <Plus className="w-4 h-4" /> {t("print.add_quota")}
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>
        ) : list.length === 0 ? (
          <div className="text-center py-16">
            <Filter className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">{t("print.no_quotas_configured")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.dept_user"), t("print.quota_type_label"),
                    t("print.usage"), t("print.limit"),
                    t("print.period_start"), t("print.actions"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {list.map(q => {
                  const pct = usagePercent(q);
                  const over = pct >= 90;
                  return (
                    <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{q.department_name || q.employee_name || "—"}</p>
                        <p className="text-xs text-slate-400">{q.department_id ? t("print.department") : t("print.employee")}</p>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 capitalize">{q.quota_type?.replace("_", " ")}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2 min-w-[150px]">
                          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div className={`h-full rounded-full ${over ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-blue-500"}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{q.current_usage} / {q.limit_value}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{q.limit_value}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{q.period_start ? new Date(q.period_start).toLocaleDateString() : "—"}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(q)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 transition"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(q.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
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
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{editing ? t("print.edit_quota") : t("print.add_quota")}</h3>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.department")}</label>
                <select value={form.department_id || ""} onChange={e => F("department_id", e.target.value || undefined)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                  <option value="">{t("print.none_employee_level")}</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.quota_type_label")}</label>
                  <select value={form.quota_type || "monthly_pages"} onChange={e => F("quota_type", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="monthly_pages">{t("print.monthly_pages")}</option>
                    <option value="daily_pages">{t("print.daily_pages")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.limit")}</label>
                  <input type="number" value={form.limit_value || ""} onChange={e => F("limit_value", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.period_start")}</label>
                <input type="date" value={form.period_start || ""} onChange={e => F("period_start", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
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
