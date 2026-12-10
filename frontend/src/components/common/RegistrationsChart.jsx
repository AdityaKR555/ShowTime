import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const shortDate = (value) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

// Line chart of registrations per day. `data` is [{ date: "2027-03-01", count: 2 }, ...].
export default function RegistrationsChart({ data = [], height = 224 }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="w-full" style={{ height }} role="img" aria-label={`Area chart of registrations per day over the last ${data.length} days, ${total} in total`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <Tooltip
            labelFormatter={shortDate}
            formatter={(value) => [value, "Registrations"]}
            contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)", fontSize: 13 }}
          />
          <Area type="monotone" dataKey="count" stroke="var(--chart-1)" strokeWidth={2} fill="url(#regFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
