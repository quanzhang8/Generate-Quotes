import { NextResponse } from "next/server";
import { fetchQuoteWithImage } from "@/lib/quotes";

export async function GET() {
  const quote = await fetchQuoteWithImage();
  return NextResponse.json(quote);
}
