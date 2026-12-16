import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { processAgentMessage } from "@/lib/ai/agentService";

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(1000),
  language: z.enum(["en", "hi"]).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string(),
      })
    )
    .optional(),
  context: z
    .object({
      currentTrainNumber: z.string().regex(/^\d{5}$/).optional(),
      currentStationCode: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid chat request format",
        },
        { status: 400 }
      );
    }

    const { message, context, language } = parsed.data;

    const agentResponse = await processAgentMessage({
      message,
      contextTrainNumber: context?.currentTrainNumber,
      language,
    });

    return NextResponse.json(
      {
        success: true,
        data: agentResponse,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: any) {
    console.error("[AI Agent API Error]:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to process railway agent query. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
