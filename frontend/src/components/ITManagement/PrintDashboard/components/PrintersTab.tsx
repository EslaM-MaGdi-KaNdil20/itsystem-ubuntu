import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Edit2, Trash2, Printer, X } from "lucide-react";
import toast from "react-hot-toast";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { Printer as PrinterType, Department } from "../types";

interface Props {
  departments: Department[];
  printers: PrinterType[];
  refreshKey: number;
  onDataChange: () => void;
}

const emptyPrinter = (): Partial<PrinterType> => ({
  name: "", brand: "", model: "", serial_number: "", ip_address: "",
  printer_type: "laser", status: "active", department_id: null,
  location: "", notes: "", monthly_duty_cycle: null, purchase_date: "", warranty_end: "",
});

export function PrintersTab({ departments, printers, refreshKey, onDataChange }: Props) {
  const { t } = useLang();
  const [list, setList] = useState<PrinterType[]>(printers);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType, setFilterType] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<PrinterType | null>(null);
  const [form, setForm] = useState<Partial<PrinterType>>(emptyPrinter());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (filterStatus) params.set("status", filterStatus);
      if (filterType) params.set("type", filterType);
      const q = params.toString();
      const data = await fetchJson<PrinterType[]>(`?${q}`);
      setList(Array.isArray(data) ? data : (data as any).data ?? []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [search, filterStatus, filterType]);

  useEffect(() => { load(); }, [load, refreshKey]);

  // Signal from App to open add modal
  useEffect(() => {
    if (refreshKey >= 100) { openAdd(); }
  }, [refreshKey]);

  const openAdd = () => { setEditing(null); setForm(emptyPrinter()); setModal(true); };
  const openEdit = (p: PrinterType) => {
    setEditing(p);
    setForm({
      ...emptyPrinter(), ...p,
      purchase_date: p.purchase_date ? String(p.purchase_date).slice(0, 10) : "",
      warranty_end: p.warranty_end ? String(p.warranty_end).slice(0, 10) : "",
    });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.name?.trim()) { toast.error(t("print.name_required")); return; }
    try {
      const payload = { ...form, department_id: form.department_id ? Number(form.department_id) : null, monthly_duty_cycle: form.monthly_duty_cycle ? Number(form.monthly_duty_cycle) : null };
      if (editing) {
        await fetchJson(`/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success(t("print.toast_printer_updated"));
      } else {
        await fetchJson("", { method: "POST", body: JSON.stringify(payload) });
        toast.success(t("print.toast_printer_created"));
      }
      setModal(false);
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("print.confirm_delete_printer"))) return;
    try {
      await fetchJson(`/${id}`, { method: "DELETE" });
      toast.success(t("print.toast_printer_deleted"));
      load();
      onDataChange();
    } catch (e: any) { toast.error(e.message); }
  };

  const F = (field: keyof PrinterType, value: any) => setForm(f => ({ ...f, [field]: value }));

  const statusBadge = (s: string) => {
    if (s === "active") return "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    if (s === "maintenance") return "bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400";
    return "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400";
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("print.search_placeholder")}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
          <option value="">{t("print.all_statuses")}</option>
          <option value="active">{t("print.status_active")}</option>
          <option value="maintenance">{t("print.status_maintenance")}</option>
          <option value="retired">{t("print.status_retired")}</option>
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
          <option value="">{t("print.all_types")}</option>
          <option value="laser">{t("print.type_laser")}</option>
          <option value="inkjet">{t("print.type_inkjet")}</option>
          <option value="dot_matrix">{t("print.type_dot_matrix")}</option>
        </select>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
          <Plus className="w-4 h-4" /> {t("print.add_printer")}
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>
        ) : list.length === 0 ? (
          <div className="text-center py-16">
            <Printer className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">{t("print.no_printers")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.name"), t("print.brand_model"), t("print.ip_address"),
                    t("print.type"), t("print.department"), t("print.status"),
                    t("print.last_activity"), t("print.actions"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {list.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{p.name}</p>
                      {p.serial_number && <p className="text-xs text-slate-400">S/N: {p.serial_number}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{[p.brand, p.model].filter(Boolean).join(" ") || "—"}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 font-mono">{p.ip_address || "—"}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 capitalize">{p.printer_type?.replace("_", " ") || "—"}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{p.department_name || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${statusBadge(p.status)}`}>{p.status}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.last_activity_at ? (
                        <div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{p.last_activity_user || "—"}</p>
                          <p className="text-xs text-slate-400">{new Date(p.last_activity_at).toLocaleDateString()}</p>
                        </div>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 transition"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white dark:bg-slate-800 p-6 pb-0 z-10 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{editing ? t("print.edit_printer") : t("print.add_printer")}</h3>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.name")} *</label>
                <input value={form.name || ""} onChange={e => F("name", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.brand")}</label>
                  <input value={form.brand || ""} onChange={e => F("brand", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.model")}</label>
                  <input value={form.model || ""} onChange={e => F("model", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.serial")}</label>
                  <input value={form.serial_number || ""} onChange={e => F("serial_number", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.ip_address")}</label>
                  <input value={form.ip_address || ""} onChange={e => F("ip_address", e.target.value)} placeholder="192.168.1.x"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.type")}</label>
                  <select value={form.printer_type || "laser"} onChange={e => F("printer_type", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="laser">{t("print.type_laser")}</option>
                    <option value="inkjet">{t("print.type_inkjet")}</option>
                    <option value="dot_matrix">{t("print.type_dot_matrix")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.status")}</label>
                  <select value={form.status || "active"} onChange={e => F("status", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="active">{t("print.status_active")}</option>
                    <option value="maintenance">{t("print.status_maintenance")}</option>
                    <option value="retired">{t("print.status_retired")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.department")}</label>
                  <select value={form.department_id || ""} onChange={e => F("department_id", e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                    <option value="">{t("print.none")}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.location")}</label>
                <input value={form.location || ""} onChange={e => F("location", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.duty_cycle")}</label>
                  <input type="number" value={form.monthly_duty_cycle || ""} onChange={e => F("monthly_duty_cycle", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.purchase_date")}</label>
                  <input type="date" value={form.purchase_date || ""} onChange={e => F("purchase_date", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.warranty_end")}</label>
                  <input type="date" value={form.warranty_end || ""} onChange={e => F("warranty_end", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t("print.notes")}</label>
                <textarea value={form.notes || ""} onChange={e => F("notes", e.target.value)} rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm resize-none" />
              </div>
            </div>
            <div className="sticky bottom-0 bg-white dark:bg-slate-800 p-6 pt-0 flex justify-end gap-3">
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
