import { useEffect, useState, useCallback } from "react";
import { FileText, AlertCircle, Clock, CheckCircle } from "lucide-react";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { PrinterTicket, Department, Printer } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

export function IncidentsTab({ refreshKey }: Props) {
  const { t } = useLang();
  const [tickets, setTickets] = useState<PrinterTicket[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson<PrinterTicket[]>("/tickets");
      setTickets(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const priorityBadge = (p: string) => {
    if (p === "high" || p === "urgent") return "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400";
    if (p === "medium") return "bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400";
    return "bg-slate-100 dark:bg-slate-500/10 text-slate-600 dark:text-slate-400";
  };

  const statusIcon = (s: string) => {
    if (s === "open") return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (s === "in_progress") return <Clock className="w-4 h-4 text-amber-500" />;
    return <CheckCircle className="w-4 h-4 text-emerald-500" />;
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.incidents_title")}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("print.incidents_desc")}</p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {tickets.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">{t("print.no_incidents")}</p>
            <p className="text-sm text-slate-400 mt-1">{t("print.no_incidents_hint")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.ticket_number"), t("print.col_title"), t("print.printer"),
                    t("print.priority"), t("print.status"), t("print.created_at_col"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {tickets.map(t_item => (
                  <tr key={t_item.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-mono text-slate-500">{t_item.ticket_number || `#${t_item.id}`}</td>
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-white">{t_item.title}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300">{t_item.printer_name || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${priorityBadge(t_item.priority)}`}>{t_item.priority}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {statusIcon(t_item.status)}
                        <span className="text-sm text-slate-600 dark:text-slate-300 capitalize">{t_item.status?.replace("_", " ")}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{t_item.created_at ? new Date(t_item.created_at).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
