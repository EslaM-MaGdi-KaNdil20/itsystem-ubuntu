import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";

interface TonerLevels {
  black: number;
  cyan: number;
  magenta: number;
  yellow: number;
}

interface Printer {
  id: string;
  name: string;
  status: "online" | "offline" | "warning";
  tonerLevels: TonerLevels;
  lastUpdated: string;
}

const printers: Printer[] = [
  {
    id: "1",
    name: "HP LaserJet Pro M404n - Floor 3",
    status: "online",
    tonerLevels: { black: 85, cyan: 92, magenta: 88, yellow: 90 },
    lastUpdated: "2 mins ago",
  },
  {
    id: "2",
    name: "Canon imageRUNNER - Marketing",
    status: "online",
    tonerLevels: { black: 45, cyan: 78, magenta: 65, yellow: 72 },
    lastUpdated: "5 mins ago",
  },
  {
    id: "3",
    name: "Xerox VersaLink - Executive Suite",
    status: "warning",
    tonerLevels: { black: 12, cyan: 25, magenta: 18, yellow: 22 },
    lastUpdated: "1 min ago",
  },
  {
    id: "4",
    name: "Epson WorkForce - HR Department",
    status: "online",
    tonerLevels: { black: 68, cyan: 85, magenta: 90, yellow: 82 },
    lastUpdated: "8 mins ago",
  },
  {
    id: "5",
    name: "Brother HL-L8360CDW - IT Office",
    status: "online",
    tonerLevels: { black: 95, cyan: 88, magenta: 91, yellow: 87 },
    lastUpdated: "3 mins ago",
  },
];

export function SupplyTable() {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm dark:shadow-none">
      <div className="p-6 border-b border-slate-200 dark:border-white/5">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Live Supply Status</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Real-time toner levels across all printers</p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/5">
              <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Printer Name
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Status
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Toner Levels
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Last Updated
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-white/5">
            {printers.map((printer) => (
              <tr
                key={printer.id}
                className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors duration-150"
              >
                <td className="px-6 py-4">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{printer.name}</p>
                </td>
                <td className="px-6 py-4">
                  <Badge
                    variant={printer.status === "online" ? "default" : "destructive"}
                    className={
                      printer.status === "online"
                        ? "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20"
                        : "bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20"
                    }
                  >
                    {printer.status === "online" ? "Online" : "Low Ink"}
                  </Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="space-y-2 min-w-[200px]">
                    {/* Black */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-8">K</span>
                      <Progress
                        value={printer.tonerLevels.black}
                        className="h-2 bg-slate-200 dark:bg-slate-700/50"
                        indicatorClassName={
                          printer.tonerLevels.black < 20
                            ? "bg-amber-500"
                            : "bg-slate-600 dark:bg-slate-400"
                        }
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-10 text-right">
                        {printer.tonerLevels.black}%
                      </span>
                    </div>
                    {/* Cyan */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-8">C</span>
                      <Progress
                        value={printer.tonerLevels.cyan}
                        className="h-2 bg-slate-200 dark:bg-slate-700/50"
                        indicatorClassName={
                          printer.tonerLevels.cyan < 20
                            ? "bg-amber-500"
                            : "bg-cyan-500 dark:bg-cyan-400"
                        }
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-10 text-right">
                        {printer.tonerLevels.cyan}%
                      </span>
                    </div>
                    {/* Magenta */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-8">M</span>
                      <Progress
                        value={printer.tonerLevels.magenta}
                        className="h-2 bg-slate-200 dark:bg-slate-700/50"
                        indicatorClassName={
                          printer.tonerLevels.magenta < 20
                            ? "bg-amber-500"
                            : "bg-pink-500 dark:bg-pink-400"
                        }
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-10 text-right">
                        {printer.tonerLevels.magenta}%
                      </span>
                    </div>
                    {/* Yellow */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-8">Y</span>
                      <Progress
                        value={printer.tonerLevels.yellow}
                        className="h-2 bg-slate-200 dark:bg-slate-700/50"
                        indicatorClassName={
                          printer.tonerLevels.yellow < 20
                            ? "bg-amber-500"
                            : "bg-yellow-500 dark:bg-yellow-400"
                        }
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-10 text-right">
                        {printer.tonerLevels.yellow}%
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{printer.lastUpdated}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
