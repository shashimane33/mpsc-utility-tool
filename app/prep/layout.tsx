import { PrepWorkspaceShell } from "@/features/prep/components/PrepWorkspaceShell";

export default function PrepLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PrepWorkspaceShell>{children}</PrepWorkspaceShell>;
}
