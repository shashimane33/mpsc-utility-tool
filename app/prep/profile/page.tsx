import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { getUserProfile } from "@/features/prep/repositories/profileRepository";
import { ProfileForm } from "@/features/prep/components/ProfileForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile | MPSC Prep",
  robots: { index: false, follow: false },
};

export default async function PrepProfilePage() {
  const user = await getAuthenticatedPrepUser();
  if (!user) {
    redirect(`/auth/login?next=${encodeURIComponent("/prep/profile")}`);
  }

  const db = await getPrepDb();
  if (!db) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Database Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The MPSC Prep database is not attached in this local runtime.
        </p>
      </main>
    );
  }

  const profile = await getUserProfile(db, user.id, {
    email: user.email,
    fullName: user.fullName ?? null,
  });

  return (
    <ProfileForm
      initialProfile={profile}
      email={user.email}
      authProvider={user.provider ?? "email"}
      avatarUrl={user.avatarUrl ?? null}
      memberSince={user.memberSince ?? null}
    />
  );
}
