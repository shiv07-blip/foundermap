import { NextResponse } from "next/server";
import {
  extractStructuredFactsFromResume,
  extractTextFromPdfBuffer,
} from "@/lib/resume/parser";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rawText = "";
    let fileName: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "No resume file provided. Upload a .pdf or .txt file." },
          { status: 400 }
        );
      }

      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "File exceeds 5 MB limit." },
          { status: 400 }
        );
      }

      fileName = file.name;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf")
      ) {
        rawText = await extractTextFromPdfBuffer(buffer);
      } else {
        rawText = buffer.toString("utf-8");
      }
    } else {
      const body = (await request.json()) as { text?: string; fileName?: string };
      rawText = typeof body.text === "string" ? body.text : "";
      fileName = typeof body.fileName === "string" ? body.fileName : undefined;
    }

    if (rawText.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            "Could not extract enough readable text from this file. Try a text-selectable PDF or paste your resume text.",
        },
        { status: 422 }
      );
    }

    const extracted = extractStructuredFactsFromResume(rawText, fileName);
    return NextResponse.json({
      extracted,
      charactersParsed: rawText.length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse resume.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
