import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";

type EvaluationOutput = {
  evaluation: {
    relevance: number;
    communication: number;
    technicalDepth: number;
    confidence: number;
    hiringManagerScore: number;
    overallScore: number;
    estimatedSpeakingTime: string;
    strengths: string[];
    redFlags: string[];
    improvementSuggestions: string[];
    interviewerLookingFor: string;
    bestCvExampleToMention: string;
    improvedAnswer: string;
  };
};

const evaluationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    evaluation: {
      type: "object",
      additionalProperties: false,
      properties: {
        relevance: { type: "integer" },
        communication: { type: "integer" },
        technicalDepth: { type: "integer" },
        confidence: { type: "integer" },
        hiringManagerScore: { type: "integer" },
        overallScore: { type: "integer" },
        estimatedSpeakingTime: { type: "string" },
        strengths: { type: "array", items: { type: "string" } },
        redFlags: { type: "array", items: { type: "string" } },
        improvementSuggestions: { type: "array", items: { type: "string" } },
        interviewerLookingFor: { type: "string" },
        bestCvExampleToMention: { type: "string" },
        improvedAnswer: { type: "string" }
      },
      required: [
        "relevance",
        "communication",
        "technicalDepth",
        "confidence",
        "hiringManagerScore",
        "overallScore",
        "estimatedSpeakingTime",
        "strengths",
        "redFlags",
        "improvementSuggestions",
        "interviewerLookingFor",
        "bestCvExampleToMention",
        "improvedAnswer"
      ]
    }
  },
  required: ["evaluation"]
} as const;

function clamp(value: number) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}

export async function POST(request: Request) {
  const body = await request.json();
  const question = String(body.question || "");
  const answer = String(body.answer || "");
  const cvExcerpt = String(body.cvExcerpt || "");
  const jobDescription = String(body.jobDescription || "");
  const requestedLength = String(body.requestedLength || "Medium");
  const lengthGuides: Record<string, string> = {
    Short: "30-60 seconds, roughly 90-150 spoken words",
    Medium: "60-90 seconds, roughly 150-220 spoken words",
    Long: "90-120 seconds, roughly 220-300 spoken words"
  };
  const lengthGuide = lengthGuides[requestedLength] || lengthGuides.Medium;

  if (!question.trim() || !answer.trim()) {
    return NextResponse.json({ error: "Question and answer are required." }, { status: 400 });
  }

  try {
    const output = await createStructuredResponse<EvaluationOutput>({
      name: "interview_answer_evaluation",
      schema: evaluationSchema,
      instructions: `Evaluate the interview answer for a student or fresh graduate applying to internships, junior tech roles, data roles, AI/ML roles, or business analyst roles.
Use strict scoring:
- 50-60 = weak, major gaps or generic answer
- 60-70 = average, partially relevant but underdeveloped
- 70-80 = good, relevant with some concrete evidence
- 80-90 = strong, specific, structured, role-aligned, and credible
- 90+ = exceptional, only when the answer is highly specific, concise, quantified or evidence-backed, and directly aligned to the job
Score relevance, communication, technical depth, confidence, hiringManagerScore, and overallScore from 0 to 100. Penalize vague answers, missing examples, unsupported claims, rambling, invented facts, and weak alignment to the job.
Generate an interview-ready improved answer for the requested length: ${lengthGuide}. Do not exceed the requested length, and do not make the answer unnecessarily long. Keep the candidate's facts honest and do not invent experience, companies, dates, degrees, certifications, technologies, or achievements.
Include estimated speaking time, strengths, red flags, what the interviewer was looking for, and the best example from the CV to mention.`,
      input: `Interview question:
${question}

Candidate answer:
${answer}

Requested improved answer length:
${requestedLength} (${lengthGuide})

CV excerpt:
${cvExcerpt}

Job description:
${jobDescription}`
    });

    return NextResponse.json({
      evaluation: {
        ...output.evaluation,
        relevance: clamp(output.evaluation.relevance),
        communication: clamp(output.evaluation.communication),
        technicalDepth: clamp(output.evaluation.technicalDepth),
        confidence: clamp(output.evaluation.confidence),
        hiringManagerScore: clamp(output.evaluation.hiringManagerScore),
        overallScore: clamp(output.evaluation.overallScore)
      }
    });
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not evaluate this answer.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
