import { NextResponse } from 'next/server';
import { prisma } from "@/lib/prisma";
import { getEditorialPost } from "@/lib/blog/editorial";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;

    const dbPost = await prisma.blogPost.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            name: true,
            email: true
          }
        }
      }
    }).catch(() => null);

    const post = dbPost ?? getEditorialPost(slug) ?? null;

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    return NextResponse.json({ post });
  } catch (error) {
    console.error("Get blog post error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
