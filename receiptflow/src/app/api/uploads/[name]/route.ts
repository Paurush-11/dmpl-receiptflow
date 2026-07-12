import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { currentUser } from "@/lib/auth";
import { uploadsDir } from "@/lib/db";

const NAME_PATTERN = /^[A-Za-z0-9-]+\.(png|jpg|webp)$/;
const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const { name } = await params;
  if (!NAME_PATTERN.test(name)) {
    return NextResponse.json({ error: "Invalid file name." }, { status: 400 });
  }

  let data: Buffer;
  try {
    data = await fs.promises.readFile(path.join(uploadsDir, name));
  } catch {
    return NextResponse.json({ error: "Receipt not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": CONTENT_TYPES[path.extname(name)] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
