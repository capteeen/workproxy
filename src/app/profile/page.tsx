import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import ProfileSettings from "@/components/account/ProfileSettings";
import { currentUser } from "@/lib/access";
import { shellData } from "@/lib/shell-data";
import { SIGNED_IN_HOME } from "@/lib/signed-in-home";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await currentUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent("/profile")}`);

  const [data, record] = await Promise.all([
    shellData(),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
        bio: true,
        resumeUrl: true,
        twitterUrl: true,
        applications: {
          orderBy: { appliedAt: "desc" },
          take: 1,
          select: { phone: true, country: true, expertise: true },
        },
      },
    }),
  ]);

  if (!record || !data.user) redirect(`/auth/login?next=${encodeURIComponent(SIGNED_IN_HOME)}`);

  const application = record.applications[0];
  const skills = application?.expertise
    ? application.expertise.split(",").map((skill) => skill.trim()).filter(Boolean)
    : [];

  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail>
      <ProfileSettings
        profile={{
          name: record.name || "",
          email: record.email,
          phone: application?.phone || "",
          country: application?.country || "",
          bio: record.bio || "",
          resumeUrl: record.resumeUrl || "",
          twitterUrl: record.twitterUrl || "",
          skills,
        }}
      />
    </AccountShell>
  );
}
