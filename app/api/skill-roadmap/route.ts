import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";
import { careerPrompt, readCareerFormData, validateCareerInput } from "@/lib/routeInput";

type RoadmapOutput = {
  missingSkillsRoadmap: {
    overview: string;
    skills: Array<{
      skill: string;
      priority: "High" | "Medium" | "Low";
      estimatedMatchScoreImpact: number;
      estimatedLearningTime: string;
      whyItMatters: string;
      milestones: string[];
      practiceProjects: string[];
      proofToAddToCv: string;
    }>;
  };
};

const roadmapSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    missingSkillsRoadmap: {
      type: "object",
      additionalProperties: false,
      properties: {
        overview: { type: "string" },
        skills: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              skill: { type: "string" },
              priority: { type: "string", enum: ["High", "Medium", "Low"] },
              estimatedMatchScoreImpact: { type: "integer" },
              estimatedLearningTime: { type: "string" },
              whyItMatters: { type: "string" },
              milestones: { type: "array", items: { type: "string" } },
              practiceProjects: { type: "array", items: { type: "string" } },
              proofToAddToCv: { type: "string" }
            },
            required: [
              "skill",
              "priority",
              "estimatedMatchScoreImpact",
              "estimatedLearningTime",
              "whyItMatters",
              "milestones",
              "practiceProjects",
              "proofToAddToCv"
            ]
          }
        }
      },
      required: ["overview", "skills"]
    }
  },
  required: ["missingSkillsRoadmap"]
} as const;

export async function POST(request: Request) {
  const input = await readCareerFormData(request);
  const error = validateCareerInput(input);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const output = await createStructuredResponse<RoadmapOutput>({
      name: "missing_skills_roadmap",
      schema: roadmapSchema,
      instructions:
        "Create an actionable missing skills roadmap for the candidate based on the CV and job description. Prioritize missing or weak skills by likely impact on match score. Include estimated score improvement, realistic learning time, milestones, practice projects, and truthful proof the user could add to their CV only after completing the work. Do not imply the user already has skills they do not show.",
      input: careerPrompt(input)
    });

    return NextResponse.json(output);
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not generate the skills roadmap.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
