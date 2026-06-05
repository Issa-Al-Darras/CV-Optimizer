import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";
import { careerPrompt, readCareerFormData, validateCareerInput } from "@/lib/routeInput";

type InterviewOutput = {
  interviewPrep: {
    likelyInterviewQuestions: string[];
    technicalQuestions: string[];
    behavioralQuestions: string[];
    starAnswerDrafts: Array<{
      question: string;
      situation: string;
      task: string;
      action: string;
      result: string;
    }>;
    weakAreasToStudy: string[];
    sevenDayPrepPlan: Array<{
      day: string;
      focus: string;
      tasks: string[];
    }>;
  };
};

const interviewSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    interviewPrep: {
      type: "object",
      additionalProperties: false,
      properties: {
        likelyInterviewQuestions: { type: "array", items: { type: "string" } },
        technicalQuestions: { type: "array", items: { type: "string" } },
        behavioralQuestions: { type: "array", items: { type: "string" } },
        starAnswerDrafts: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              question: { type: "string" },
              situation: { type: "string" },
              task: { type: "string" },
              action: { type: "string" },
              result: { type: "string" }
            },
            required: ["question", "situation", "task", "action", "result"]
          }
        },
        weakAreasToStudy: { type: "array", items: { type: "string" } },
        sevenDayPrepPlan: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              day: { type: "string" },
              focus: { type: "string" },
              tasks: { type: "array", items: { type: "string" } }
            },
            required: ["day", "focus", "tasks"]
          }
        }
      },
      required: [
        "likelyInterviewQuestions",
        "technicalQuestions",
        "behavioralQuestions",
        "starAnswerDrafts",
        "weakAreasToStudy",
        "sevenDayPrepPlan"
      ]
    }
  },
  required: ["interviewPrep"]
} as const;

export async function POST(request: Request) {
  const input = await readCareerFormData(request);
  const error = validateCareerInput(input);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const output = await createStructuredResponse<InterviewOutput>({
      name: "interview_prep",
      schema: interviewSchema,
      instructions:
        "Generate interview prep output only. Questions and STAR drafts must be specific to the CV and job description. Do not invent fake experiences; if a STAR answer needs missing details, write a conservative draft based only on provided CV/project evidence.",
      input: careerPrompt(input)
    });

    return NextResponse.json(output);
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not generate interview prep.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
