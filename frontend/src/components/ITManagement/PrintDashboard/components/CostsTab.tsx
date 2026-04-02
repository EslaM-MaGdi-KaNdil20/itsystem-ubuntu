import { useEffect, useState, useCallback } from "react";
import { DollarSign, Save, Plus, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { CostSettings, CostByDept, CostByUser, DeptBudget, Printer, Department } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

export function CostsTab({ printers, departments, refreshKey }: Props) {
  const { t } = useLang();
  const [settings, setSettings] = useState<CostSettings[]>([]);
  const [byDept, setByDept] = useState<CostByDept[]>([]);
  const [byUser, setByUser] = useState<CostByUser[]>([]);
  const [budgets, setBudgets] = useState<DeptBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [budgetModal, setBudgetModal] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ department_id: "", monthly_budget: "" });
  const [costForm, setCostForm] = useState({ printer_id: "", bw_page_cost: "0.02", color_page_cost: "0.10", paper_cost: "0.01" });
  const [costModal, setCostModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, d, u, b] = await Promise.all([
        fetchJson<CostSettings[]>("/cost/settings"),
        fetchJson<CostByDept[]>("/cost/by-dept"),
        fetchJson<CostByUser[]>("/cost/by-user"),
        fetchJson<DeptBudget[]>("/cost/budgets"),
      ]);
      setSettings(Array.isArray(s) ? s : []);
      setByDept(Array.isArray(d) ? d : []);
      setByUser(Array.isArray(u) ? u : []);
      setBudgets(Array.isArray(b) ? b : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const saveCost = async () => {
    if (!costForm.printer_id) { toast.error(t("print.select_printer_error")); return; }
    try {
      await fetchJson("/cost/settings", {
        method: "POST",
        body: JSON.stringify({
          printer_id: Number(costForm.printer_id),
          bw_page_cost: Number(costForm.bw_page_cost),
          color_page_cost: Number(costForm.color_page_cost),
          paper_cost: Number(costForm.paper_cost),
        }),
      });
      toast.success(t("print.cost_saved"));
      setCostModal(false);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const saveBudget = async () => {
    if (!budgetForm.department_id) { toast.error(t("print.select_dept_error")); return; }
    try {
      await fetchJson("/cost/budgets", {
        method: "POST",
        body: JSON.stringify({
          department_id: Number(budgetForm.department_id),
          monthly_budget: Number(budgetForm.monthly_budget),
        }),
      });
      toast.success(t("print.budget_saved"));
      setBudgetModal(false);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.costs_title")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.costs_desc")}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setCostForm({ printer_id: "", bw_page_cost: "0.02", color_page_cost: "0.10", paper_cost: "0.01" }); setCostModal(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm">
            <DollarSign className="w-4 h-4" /> {t("print.set_cost")}
          </button>
          <button onClick={() => { setBudgetForm({ department_id: "", monthly_budget: "" }); setBudgetModal(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
            <Plus className="w-4 h-4" /> {t("print.set_budget")}
          </button>
        </div>
      </div>

      {/* Cost Settings Table */}
      {settings.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="font-semibold text-slate-900 dark:text-white">{t("print.cost_settings")}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[t("print.printer"), t("print.bw_cost_per_page"), t("print.color_cost_per_page"), t("print.paper_cost_label")].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {settings.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="px-5 py-3 text-sm font-medium text-slate-900 dark:text-white">{s.printer_name}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">${Number(s.bw_page_cost).toFixed(3)}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">${Number(s.color_page_cost).toFixed(3)}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">${Number(s.paper_cost).toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost by Department Chart */}
        {byDept.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">{t("print.cost_by_dept")}</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={byDept}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="department_name" stroke="#64748b" style={{ fontSize: "11px" }} />
                <YAxis stroke="#64748b" style={{ fontSize: "11px" }} />
                <Tooltip formatter={(v: number) => `$${Number(v).toFixed(2)}`} contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", borderRadius: "12px" }} />
                <Bar dataKey="total_cost" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Department Budgets */}
        {budgets.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">{t("print.dept_budgets")}</h3>
            <div className="space-y-4">
              {budgets.map(b => {
                const pct = b.monthly_budget > 0 ? Math.min((Number(b.current_spend) / Number(b.monthly_budget)) * 100, 100) : 0;
                const over = pct >= 90;
                return (
                  <div key={b.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/30">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{b.department_name}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">${Number(b.current_spend).toFixed(2)} / ${Number(b.monthly_budget).toFixed(2)}</p>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${over ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Cost by User */}
      {byUser.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="font-semibold text-slate-900 dark:text-white">{t("print.cost_by_user")}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[t("print.user"), t("print.total_cost"), t("print.pages"), t("print.color_pages")].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {byUser.map((u, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="px-5 py-3 text-sm font-medium text-slate-900 dark:text-white">{u.username}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">${Number(u.total_cost).toFixed(2)}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{u.total_pages}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{u.color_pages}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cost Settings Modal */}
      {costModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setCostModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.set_printer_cost")}</h3>
              <button onClick={() => setCostModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.printer")}</label>
                <select value={costForm.printer_id} onChange={e => setCostForm({...costForm, printer_id: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                  <option value="">{t("print.select_printer")}...</option>
                  {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.bw_per_page")}</label>
                  <input type="number" step="0.001" value={costForm.bw_page_cost} onChange={e => setCostForm({...costForm, bw_page_cost: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.color_per_page")}</label>
                  <input type="number" step="0.001" value={costForm.color_page_cost} onChange={e => setCostForm({...costForm, color_page_cost: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.paper_per_page")}</label>
                  <input type="number" step="0.001" value={costForm.paper_cost} onChange={e => setCostForm({...costForm, paper_cost: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setCostModal(false)} className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
              <button onClick={saveCost} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">{t("print.save")}</button>
            </div>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {budgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setBudgetModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.set_dept_budget")}</h3>
              <button onClick={() => setBudgetModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.department")}</label>
                <select value={budgetForm.department_id} onChange={e => setBudgetForm({...budgetForm, department_id: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                  <option value="">{t("print.select_dept")}</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.monthly_budget")} ($)</label>
                <input type="number" value={budgetForm.monthly_budget} onChange={e => setBudgetForm({...budgetForm, monthly_budget: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setBudgetModal(false)} className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t("print.cancel")}</button>
              <button onClick={saveBudget} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">{t("print.save")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
