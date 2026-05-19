interface Props { value: number; max?: number; label?: string }

export function Rating({ value, max = 5, label }: Props) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${value}/${max}`}>
      {label && <span className="text-xs text-gray-600 mr-1">{label}</span>}
      {Array.from({ length: max }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`w-4 h-4 ${i < value ? 'fill-brand-500' : 'fill-gray-300'}`}
        >
          <path d="M10 1.5l2.6 5.3 5.9.86-4.25 4.14 1 5.86L10 14.9l-5.25 2.76 1-5.86L1.5 7.66l5.9-.86z" />
        </svg>
      ))}
    </span>
  );
}
