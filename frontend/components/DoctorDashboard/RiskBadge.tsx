interface RiskBadgeProps {
  level: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md';
}

export function RiskBadge({ level, size = 'md' }: RiskBadgeProps) {
  const styles = {
    high: 'bg-red-100 text-red-800 border-red-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    low: 'bg-green-100 text-green-800 border-green-200'
  };

  const labels = {
    high: '높음',
    medium: '중간',
    low: '낮음'
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold border ${styles[level]} ${sizeClasses[size]}`}
      role="status"
      aria-label={`위험도 ${labels[level]}`}
    >
      <span aria-hidden="true">⚠️</span>
      {labels[level]}
    </span>
  );
}
