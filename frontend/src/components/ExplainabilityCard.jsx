import React from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, Cell } from "recharts";
import { Info, HelpCircle } from "lucide-react";

export default function ExplainabilityCard({ explainability }) {
  if (!explainability || !explainability.contributions) {
    return (
      <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-tertiary)" }}>
        <HelpCircle size={32} style={{ marginBottom: "0.5rem" }} />
        <div>Inference data unavailable. Score a profile to review feature explanations.</div>
      </div>
    );
  }

  const { base_value, prediction_score, contributions } = explainability;

  // Format data for Recharts
  const chartData = contributions.map(c => ({
    name: c.feature,
    contribution: c.contribution,
    description: c.description
  }));

  // Recharts custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isPositive = data.contribution >= 0;
      return (
        <div className="glass-panel" style={{
          padding: "0.75rem 1rem",
          border: `1px solid ${isPositive ? "var(--success)" : "var(--danger)"}`,
          background: "var(--bg-glass-active)",
          boxShadow: "var(--shadow-md)",
          maxWidth: "280px"
        }}>
          <div style={{ fontWeight: "600", fontSize: "0.85rem", marginBottom: "0.25rem" }}>{data.name}</div>
          <div style={{
            fontSize: "0.9rem",
            fontWeight: "700",
            color: isPositive ? "var(--success)" : "var(--danger)",
            marginBottom: "0.5rem"
          }}>
            {isPositive ? "+" : ""}{data.contribution.toFixed(1)}% Impact
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: "1.3" }}>
            {data.description}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-slide-up">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div>
          <h3 style={{ fontSize: "1.15rem", fontWeight: "600", fontFamily: "var(--font-heading)" }}>Explainable AI (XAI) Report</h3>
          <span style={{ fontSize: "0.75rem", color: "var(--text-tertiary)" }}>
            Mathematical feature impact summing to {prediction_score}% fit score
          </span>
        </div>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          background: "var(--bg-tertiary)",
          padding: "0.35rem 0.75rem",
          borderRadius: "var(--radius-xs)",
          fontSize: "0.75rem",
          fontWeight: "500",
          color: "var(--text-secondary)"
        }}>
          <Info size={14} /> Base Score: {base_value}%
        </div>
      </div>

      {/* Horizontal Waterfall/Contribution Bar Chart */}
      <div style={{ width: "100%", height: "240px", marginBottom: "1.5rem", background: "rgba(255,255,255,0.01)", borderRadius: "var(--radius-sm)", padding: "0.5rem" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
          >
            <XAxis
              type="number"
              domain={[-30, 30]}
              tick={{ fill: "var(--text-tertiary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--border-light)" }}
              tickLine={false}
            />
            <YAxis
              dataKey="name"
              type="category"
              tick={{ fill: "var(--text-primary)", fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={130}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.02)" }} />
            <ReferenceLine x={0} stroke="var(--text-tertiary)" strokeWidth={1} strokeDasharray="3 3" />
            <Bar dataKey="contribution" radius={4} barSize={14}>
              {chartData.map((entry, index) => {
                const isPositive = entry.contribution >= 0;
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={isPositive ? "var(--success)" : "var(--danger)"}
                    style={{
                      filter: `drop-shadow(0px 2px 6px ${isPositive ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"})`
                    }}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed factor breakdown list */}
      <div className="contrib-list">
        {contributions.map((c, i) => {
          const isPositive = c.contribution >= 0;
          const absVal = Math.min(Math.abs(c.contribution) * 3.3, 100); // Scaled for visual bar rendering (max 30% contribution is full bar)
          
          return (
            <div className="contrib-item" key={i}>
              <div className="contrib-name">{c.feature}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                <div className="contrib-track">
                  <div
                    className={`contrib-bar ${isPositive ? 'contrib-bar-positive' : 'contrib-bar-negative'}`}
                    style={{
                      width: `${absVal}%`,
                      // In a centered vertical axis layout, negative bars float right in their half, but in our simplified list we render absolute weights
                    }}
                  />
                </div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", lineHeight: "1.2" }}>
                  {c.description}
                </div>
              </div>
              <div className={`contrib-value ${isPositive ? 'contrib-value-positive' : 'contrib-value-negative'}`}>
                {isPositive ? "+" : ""}{c.contribution.toFixed(1)}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
