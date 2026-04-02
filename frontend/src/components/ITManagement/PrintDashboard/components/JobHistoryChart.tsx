import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const data = [
  { day: "Mon", jobs: 180 },
  { day: "Tue", jobs: 240 },
  { day: "Wed", jobs: 190 },
  { day: "Thu", jobs: 280 },
  { day: "Fri", jobs: 320 },
  { day: "Sat", jobs: 90 },
  { day: "Sun", jobs: 65 },
];

export function JobHistoryChart() {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 shadow-sm dark:shadow-none">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Job History</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Print volume over the last 7 days</p>
      </div>
      
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="jobGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
          <XAxis
            dataKey="day"
            stroke="#64748b"
            style={{ fontSize: "12px" }}
            tickLine={false}
            axisLine={{ stroke: "rgba(148, 163, 184, 0.2)" }}
          />
          <YAxis
            stroke="#64748b"
            style={{ fontSize: "12px" }}
            tickLine={false}
            axisLine={{ stroke: "rgba(148, 163, 184, 0.2)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--tooltip-bg, rgba(255, 255, 255, 0.95))",
              border: "1px solid rgba(148, 163, 184, 0.2)",
              borderRadius: "12px",
              padding: "12px",
              backdropFilter: "blur(10px)",
              color: "#0f172a"
            }}
            labelStyle={{ fontWeight: 600, marginBottom: "4px" }}
            itemStyle={{ color: "#3b82f6" }}
          />
          <Area
            type="monotone"
            dataKey="jobs"
            stroke="#3b82f6"
            strokeWidth={3}
            fill="url(#jobGradient)"
            activeDot={{ r: 6, fill: "#3b82f6" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
