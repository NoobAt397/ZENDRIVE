import { NextRequest, NextResponse } from "next/server";
import { getModel, ChatMessage } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history } = body as {
      message: string;
      history: ChatMessage[];
    };

    if (!message?.trim()) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const model = getModel(); // initialised here, not at build time
    const chat = model.startChat({ history: history ?? [] });
    const result = await chat.sendMessage(message);
    const text = result.response.text();

    return NextResponse.json({ reply: text });
  } catch (err: unknown) {
    console.error("[/api/chat] Error:", err);

    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";

    if (message.includes("API_KEY") || message.includes("API key") || message.includes("GEMINI_API_KEY")) {
      return NextResponse.json(
        {
          error:
            "Gemini API key is missing or invalid. " +
            "Add GEMINI_API_KEY in Vercel → Settings → Environment Variables.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
