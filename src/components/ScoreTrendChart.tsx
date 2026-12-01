"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ScorePoint {
  label: string;
  total: number;
  twk: number;
  tiu: number;
  tkp: number;
}

export function ScoreTrendChart({ data }: { data: ScorePoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-secondary bg-paper rounded-lg border border-hairline">
        Selesaikan minimal 1 sesi latihan atau simulasi CAT untuk melihat grafik tren skor.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid stroke="#E5E3DC" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#5C5A54" }}
            stroke="#E5E3DC"
          />
          <YAxis tick={{ fontSize: 11, fill: "#5C5A54" }} stroke="#E5E3DC" />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#E5E3DC",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="total"
            name="Total Skor"
            stroke="#165B45"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#165B45" }}
          />
          <Line
            type="monotone"
            dataKey="tiu"
            name="TIU"
            stroke="#C25E28"
            strokeWidth={1.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

