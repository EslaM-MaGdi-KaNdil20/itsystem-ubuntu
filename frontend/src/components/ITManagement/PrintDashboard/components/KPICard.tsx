import { LucideIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  color: "blue" | "emerald" | "amber" | "purple";
}

const colorMap = {
  blue: {
    glow: "rgba(59, 130, 246, 0.15)",
    iconBg: "bg-blue-100 dark:bg-blue-500/10",
    iconColor: "text-blue-600 dark:text-blue-400",
    trendColor: "text-blue-600 dark:text-blue-400",
  },
  emerald: {
    glow: "rgba(16, 185, 129, 0.15)",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    trendColor: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    glow: "rgba(245, 158, 11, 0.15)",
    iconBg: "bg-amber-100 dark:bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    trendColor: "text-amber-600 dark:text-amber-400",
  },
  purple: {
    glow: "rgba(168, 85, 247, 0.15)",
    iconBg: "bg-purple-100 dark:bg-purple-500/10",
    iconColor: "text-purple-600 dark:text-purple-400",
    trendColor: "text-purple-600 dark:text-purple-400",
  },
};

export function KPICard({ title, value, icon: Icon, trend, trendUp, color }: KPICardProps) {
  const colors = colorMap[color];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all duration-300 shadow-sm dark:shadow-none">
      {/* Orbital glow effect */}
      <div
        className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-30 dark:opacity-30"
        style={{ backgroundColor: colors.glow }}
      />
      
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-3 rounded-xl ${colors.iconBg}`}>
            <Icon className={`w-6 h-6 ${colors.iconColor}`} />
          </div>
          {trend && (
            <span className={`text-sm font-semibold ${colors.trendColor}`}>
              {trend}
            </span>
          )}
        </div>
        
        <div className="space-y-1">
          <p className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{value}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{title}</p>
        </div>
      </div>
    </div>
  );
}
