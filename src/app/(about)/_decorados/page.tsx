import { DepartmentPage, departmentMetadata } from "@/components/public/department-page";

export const metadata = departmentMetadata("decorados");

export default function Decorados() {
  return <DepartmentPage department="decorados" />;
}
