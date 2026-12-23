import { DepartmentPage, departmentMetadata } from "@/components/public/department-page";

export const metadata = departmentMetadata("vestuario");

export default function Vestuario() {
  return <DepartmentPage department="vestuario" />;
}
