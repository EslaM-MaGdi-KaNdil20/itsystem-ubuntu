import { useEffect, useState, useCallback } from "react";
import { Settings, Plus, Edit2, Trash2, X, Shield, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { PrintPolicy, PolicyViolation, Department, Printer } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

const emptyPolicy = (): Partial<PrintPolicy> => ({
  name: "", department_id: 0, allow_color: true, require_duplex: false,
  daily_page_limit: 0, monthly_page_limit: 0, allowed_hours_start: "08:00", allowed_hours_end: "18:00",
});

export function PoliciesTab({ departments, refreshKey }: Props) {
  const { t } = useLang();
  const [policies, setPolicies] = useState<PrintPolicy[]>([]);
  const [violations, setViolations] = useState<PolicyViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<PrintPolicy | null>(null);
  const [form, setForm] = useState<Partial<PrintPolicy>>(emptyPolicy());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, v] = await Promise.all([
        fetchJson<PrintPolicy[]>("/policies"),
        fetchJson<PolicyViolation[]>("/policies/violations"),
      ]);
      setPolicies(Array.isArray(p) ? p : []);
      setViolations(Array.isArray(v) ? v : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const openAdd = () => { setEditing(null); setForm(emptyPolicy()); setModal(true); };
  const openEdit = (p: PrintPolicy) => { setEditing(p); setForm({ ...emptyPolicy(), ...p }); setModal(true); };

  const handleSave = async () => {
    if (!form.name?.trim()) { toast.error(t("print.policy_name_required")); return; }
    try {
      const payload = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        daily_page_limit: Number(form.daily_page_limit) || 0,
        monthly_page_limit: Number(form.monthly_page_limit) || 0,
      };
      if (editing) {
        await fetchJson(`/policies/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success(t("print.policy_updated"));
      } else {
        await fetchJson("/policies", { method: "POST", body: JSON.stringify(payload) });
        toast.success(t("print.policy_created"));
      }
      setModal(false);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("print.confirm_delete_policy"))) return;
    try {
      await fetchJson(`/policies/${id}`, { method: "DELETE" });
      toast.success(t("print.policy_deleted"));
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
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.tab_policies")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.policies_desc")}</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
          <Plus className="w-4 h-4" /> {t("print.add_policy")}
        </button>
      </div>

      {/* Policies Grid */}
      {policies.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5">
          <Shield className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-500">{t("print.no_policies")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {policies.map(p => (
            <div key={p.id} className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{p.department_name || t("print.all_departments")}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                  <span className="text-slate-500">{t("print.color_printing")}</span>
                  <span className={p.allow_color ? "text-emerald-600 font-medium" : "text-red-500 font-medium"}>{p.allow_color ? t("print.allowed") : t("print.blocked")}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                  <span className="text-slate-500">{t("print.duplex_req")}</span>
                  <span className={p.require_duplex ? "text-blue-600 font-medium" : "text-slate-400"}>{p.require_duplex ? t("print.yes") : t("print.no")}</span>
                </div>
                {(p.daily_page_limit > 0) && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                    <span className="text-slate-500">{t("print.daily_limit")}</span>
                    <span className="text-slate-900 dark:text-white font-medium">{p.daily_page_limit} {t("print.pages")}</span>
                  </div>
                )}
                {(p.monthly_page_limit > 0) && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                    <span className="text-slate-500">{t("print.monthly_limit")}</span>
                    <span className="text-slate-900 dark:text-white font-medium">{p.monthly_page_limit} {t("print.pages")}</span>
                  </div>
                )}
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                  <span className="text-slate-500">{t("print.allowed_hours")}</span>
                  <span className="text-slate-900 dark:text-white font-medium">{p.allowed_hours_start} — {p.allowed_hours_end}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Violations */}
      {violations.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" /> {t("print.violations")} ({violations.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.user"), t("print.document"), t("print.violation_label"),
                    t("print.printer"), t("print.pages"), t("print.date"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {violations.map((v, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="px-5 py-3 text-sm font-medium text-slate-900 dark:text-white">{v.username}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300 max-w-[180px] truncate">{v.document_name || "—"}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-lg bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400">
                        {v.violation_type?.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{v.printer_name || "—"}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{v.pages}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{v.occurred_at ? new Date(v.occurred_at).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{editing ? t("print.edit_policy") : t("print.add_policy")}</h3>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.policy_name")} *</label>
                <input value={form.name || ""} onChange={e => F("name", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.department")}</label>
                <select value={form.department_id || ""} onChange={e => F("department_id", e.target.value || null)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                  <option value="">{t("print.all_departments")}</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.allow_color ?? true} onChange={e => F("allow_color", e.target.checked)} className="rounded" />
                  <span className="text-sm text-slate-700 dark:text-slate-300">{t("print.allow_color")}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.require_duplex ?? false} onChange={e => F("require_duplex", e.target.checked)} className="rounded" />
                  <span className="text-sm text-slate-700 dark:text-slate-300">{t("print.require_duplex")}</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.daily_limit")}</label>
                  <input type="number" value={form.daily_page_limit || ""} onChange={e => F("daily_page_limit", e.target.value)} placeholder={t("print.unlimited_hint")}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.monthly_limit")}</label>
                  <input type="number" value={form.monthly_page_limit || ""} onChange={e => F("monthly_page_limit", e.target.value)} placeholder={t("print.unlimited_hint")}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.allowed_from")}</label>
                  <input type="time" value={form.allowed_hours_start || "08:00"} onChange={e => F("allowed_hours_start", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.allowed_until")}</label>
                  <input type="time" value={form.allowed_hours_end || "18:00"} onChange={e => F("allowed_hours_end", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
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
