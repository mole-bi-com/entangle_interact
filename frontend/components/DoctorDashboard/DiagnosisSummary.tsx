import type { DiagnosisData } from '@/types/patient';

interface DiagnosisSummaryProps {
  diagnosis: DiagnosisData;
  maxItems?: number;
}

export function DiagnosisSummary({ diagnosis, maxItems = 2 }: DiagnosisSummaryProps) {
  const primaryDiagnosis = diagnosis['기본 진단'] || [];
  const comorbidities = diagnosis['동반 질환'] || [];

  const allItems = [...primaryDiagnosis, ...comorbidities];
  const displayItems = allItems.slice(0, maxItems);
  const remainingCount = allItems.length - displayItems.length;

  if (allItems.length === 0) {
    return <span className="text-sm text-gray-500">진단 정보 없음</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {displayItems.map((item, index) => (
        <span
          key={index}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
        >
          {item}
        </span>
      ))}
      {remainingCount > 0 && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
          +{remainingCount}
        </span>
      )}
    </div>
  );
}
