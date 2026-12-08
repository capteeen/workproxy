import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import DashboardClient, { DashboardData } from "@/components/DashboardClient";
import { prisma } from "@/lib/prisma";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { getOrCreateWallet } from "@/lib/wallet/service";

export default async function DashboardServerPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/auth/login");
  }

  // Fetch the real user from Supabase using Prisma
  const userId = (session.user as any).id;

  if (!userId) {
    console.error("No userId found in session. Forcing re-login.");
    redirect("/auth/login?error=SessionExpired");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      applications: true,
      listings: true,
    }
  });

  if (!dbUser) redirect("/auth/login");

  const workerApp = dbUser.applications[0];

  // Fetch Match Requests for accounts owned by this user
  const matchRequests = await prisma.match.findMany({
    where: {
      listing: { ownerId: userId },
      status: "PENDING"
    },
    include: {
      worker: true,
      listing: true
    }
  });

  // Fetch notifications
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 10
  });

  // Dynamically map real Prisma records into the Dashboard UI format
  const userData: DashboardData = {
    name: dbUser.name || "Unknown User",
    email: dbUser.email || "",
    bio: dbUser.bio || "",
    resumeUrl: dbUser.resumeUrl || "",
    twitterUrl: dbUser.twitterUrl || "",
    phone: workerApp?.phone || "Not Set",
    country: workerApp?.country || "Global",
    skills: workerApp?.expertise ? workerApp.expertise.split(',').map((s: string) => s.trim()).filter(Boolean) : [],
    tier: "Standard",
    tierClass: "tier-standard",
    rating: 0.0,
    earnings: { total: 0, thisMonth: 0, pending: 0 },
    transactions: [],
    notifications: notifications.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      read: n.read,
      createdAt: n.createdAt.toLocaleDateString()
    })),
    
    // Convert DB Account Listings
    accounts: dbUser.listings.map((l: any) => ({
      platform: l.platform,
      status: l.status,
      owner: "You", 
      earned: 0,
      pct: l.ownerSplit,
      color: "#00d4aa"
    })),
    
    // Convert DB Worker Applications
    applications: dbUser.applications.map((app: any) => ({
      platform: "Work Proxy Platform Access",
      status: app.status,
      applied: app.appliedAt.toLocaleDateString(),
    })),

    // Match requests for owners to see who applied
    requests: matchRequests.map(r => ({
      id: r.id,
      workerName: r.worker.name || "Anonymous",
      platform: r.listing.platform,
      appliedAt: r.createdAt.toLocaleDateString()
    })),
    
    reports: [],
    fundingBalance: null,
    fundingCurrency: null,
  };

  try {
    const policy = await getPricingPolicy();
    const wallet = await getOrCreateWallet(userId, policy.currency);
    userData.fundingBalance = wallet.balance;
    userData.fundingCurrency = wallet.currency;
  } catch {
    userData.fundingBalance = "0.00";
    userData.fundingCurrency = "NGN";
  }

  return <DashboardClient userData={userData} />;
}
