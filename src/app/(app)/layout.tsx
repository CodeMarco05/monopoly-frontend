import { RequireLogin } from "@/components/layout/require-login";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <RequireLogin>{children}</RequireLogin>;
}
