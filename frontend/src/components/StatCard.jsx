import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function StatCard({ label, value, icon: Icon, iconColor, change, changePct, subtitle, accent }) {
  const isUp   = changePct > 0;
  const isDown = changePct < 0;
  const isFlat = changePct === 0 || changePct == null;

  return (
    <div className="stat-card animate-fade-in" style={accent ? { borderTop: `2px solid ${accent}` } : {}}>
      <div className="flex justify-between items-start">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: `${iconColor}18`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Icon size={17} color={iconColor} />
          </div>
        )}
      </div>

      <div className="stat-value">{value ?? '—'}</div>

      {subtitle && <p className="text-xs text-muted">{subtitle}</p>}

      {changePct != null && (
        <div className={`stat-change flex items-center gap-1 ${isUp ? 'up' : isDown ? 'down' : 'flat'}`}>
          {isUp   && <TrendingUp  size={13} />}
          {isDown && <TrendingDown size={13} />}
          {isFlat && <Minus        size={13} />}
          <span>
            {isFlat ? 'No change' : `${Math.abs(changePct)}% vs yesterday`}
          </span>
        </div>
      )}
    </div>
  );
}
