import type { Department } from "@/features/editorial/departments";

// Original line studies for the workshop pages: a stage elevation and a bodice pattern.
export function DepartmentDrawing({ department }: { department: Department }) {
  return <svg viewBox="0 0 300 178" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true" focusable="false">
    {department === "decorados" ? <>
      <path d="M22 145h256M33 140V27h234v113M40 139V34h220v105M53 138V43h194v95M63 139V53h174v86" />
      <path d="M42 136c20-17 36-49 38-92M259 136c-20-17-36-49-38-92M54 45q96 37 192 0M63 54q87 34 174 0M42 139l50-28h114l53 28ZM92 111V71h114v40M80 119h138M65 127h169" />
      <path d="M150 14v145M17 33h265M24 153h252M40 149v9m220-9v9" strokeDasharray="3 5" opacity=".65" />
    </> : <>
      <path d="M35 46l31-18q4 21 24 22l18 42-9 58-67-2 6-70q13-15-3-32ZM132 45l27-19q16 8 26 9l-3 27q1 23 19 29l4 55-72 4 3-67Z" />
      <path d="M38 52l26-16q6 19 23 20l15 37-8 51-57-1 6-64q11-12-5-27ZM139 48l19-14q15 7 20 7l-2 22q2 19 18 32l4 45-59 4Z" strokeDasharray="3 4" opacity=".8"/>
      <path d="M55 146l12-48 5 49m76 1 11-45 8 44M215 66q17-42 34-28 15 11 22 36l-11 65-42-5 10-53Z" />
      <path d="M36 116l55-5m44 1 51-6m47-49-4 60m-3-7 3 7 5-6M25 158l247-3" strokeDasharray="3 4" opacity=".65"/>
    </>}
  </svg>;
}
