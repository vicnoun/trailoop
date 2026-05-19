'use client';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Props { data: { d: number; e: number }[] | null }

export default function ElevationProfile({ data }: Props) {
  if (!data || data.length === 0) return <p className="text-sm text-gray-500">—</p>;
  const minE = Math.min(...data.map((p) => p.e));
  const maxE = Math.max(...data.map((p) => p.e));
  return (
    <div className="w-full h-56 border rounded-lg bg-white p-2">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="elev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3f8b44" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#3f8b44" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <XAxis dataKey="d" tickFormatter={(v) => `${v}km`} stroke="#888" fontSize={11} />
          <YAxis domain={[Math.floor(minE / 10) * 10, Math.ceil(maxE / 10) * 10]} stroke="#888" fontSize={11} unit="m" />
          <Tooltip
            formatter={(v: any) => [`${v} m`, 'Altitude']}
            labelFormatter={(l: any) => `${l} km`}
            contentStyle={{ fontSize: 12 }}
          />
          <Area type="monotone" dataKey="e" stroke="#306f35" strokeWidth={2} fill="url(#elev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
