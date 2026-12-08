import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { HttpError } from "@/lib/http";

export type AppUser = { id: string; email: string; name: string | null; role: string };

export async function currentUser(): Promise<AppUser | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; email?: string | null; name?: string | null; role?: string } | undefined;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email, name: user.name ?? null, role: user.role ?? "worker" };
}

export async function requireUser(): Promise<AppUser> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Sign in required.");
  return user;
}
