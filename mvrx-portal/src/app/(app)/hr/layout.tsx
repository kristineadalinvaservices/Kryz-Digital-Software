import { HrNav } from "./HrNav";

export default function HrLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HrNav />
      {children}
    </>
  );
}
