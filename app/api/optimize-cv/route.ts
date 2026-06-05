import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";
import { careerPrompt, readCareerFormData, validateCareerInput } from "@/lib/routeInput";

type OptimizeOutput = {
  cvOptimizer: {
    improvedProfessionalSummary: string;
    optimizedSkillsSection: string[];
    rewrittenProjectBullets: string[];
    rewrittenExperienceBullets: string[];
    atsKeywordsToAdd: string[];
    beforeAfterComparison: Array<{ before: string; after: string; explanation: string }>;
    changeExplanation: string[];
    fullResumeRewrite: {
      originalResume: string;
      optimizedResume: string;
      atsScoreBefore: number;
      atsScoreAfter: number;
      improvementExplanation: string[];
      technicalPreservationCheck: {
        estimatedTechnicalRetentionPercent: number;
        removedTechnologies: string[];
        removedFrameworks: string[];
        removedDatasets: string[];
        removedCertifications: string[];
        removedProjects: string[];
        removedAchievements: string[];
        validationWarnings: string[];
      };
    };
  };
};

const optimizeSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    cvOptimizer: {
      type: "object",
      additionalProperties: false,
      properties: {
        improvedProfessionalSummary: { type: "string" },
        optimizedSkillsSection: { type: "array", items: { type: "string" } },
        rewrittenProjectBullets: { type: "array", items: { type: "string" } },
        rewrittenExperienceBullets: { type: "array", items: { type: "string" } },
        atsKeywordsToAdd: { type: "array", items: { type: "string" } },
        beforeAfterComparison: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              before: { type: "string" },
              after: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["before", "after", "explanation"]
          }
        },
        changeExplanation: { type: "array", items: { type: "string" } },
        fullResumeRewrite: {
          type: "object",
          additionalProperties: false,
          properties: {
            originalResume: { type: "string" },
            optimizedResume: { type: "string" },
            atsScoreBefore: { type: "integer" },
            atsScoreAfter: { type: "integer" },
            improvementExplanation: { type: "array", items: { type: "string" } },
            technicalPreservationCheck: {
              type: "object",
              additionalProperties: false,
              properties: {
                estimatedTechnicalRetentionPercent: { type: "integer" },
                removedTechnologies: { type: "array", items: { type: "string" } },
                removedFrameworks: { type: "array", items: { type: "string" } },
                removedDatasets: { type: "array", items: { type: "string" } },
                removedCertifications: { type: "array", items: { type: "string" } },
                removedProjects: { type: "array", items: { type: "string" } },
                removedAchievements: { type: "array", items: { type: "string" } },
                validationWarnings: { type: "array", items: { type: "string" } }
              },
              required: [
                "estimatedTechnicalRetentionPercent",
                "removedTechnologies",
                "removedFrameworks",
                "removedDatasets",
                "removedCertifications",
                "removedProjects",
                "removedAchievements",
                "validationWarnings"
              ]
            }
          },
          required: [
            "originalResume",
            "optimizedResume",
            "atsScoreBefore",
            "atsScoreAfter",
            "improvementExplanation",
            "technicalPreservationCheck"
          ]
        }
      },
      required: [
        "improvedProfessionalSummary",
        "optimizedSkillsSection",
        "rewrittenProjectBullets",
        "rewrittenExperienceBullets",
        "atsKeywordsToAdd",
        "beforeAfterComparison",
        "changeExplanation",
        "fullResumeRewrite"
      ]
    }
  },
  required: ["cvOptimizer"]
} as const;

export async function POST(request: Request) {
  const input = await readCareerFormData(request);
  const error = validateCareerInput(input);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const output = await createStructuredResponse<OptimizeOutput>({
      name: "optimize_cv",
      schema: optimizeSchema,
      instructions:
        "Generate CV optimization output only, including a complete optimized resume ready to submit. Preserve the candidate's name, contact information, education, companies, dates, real experience, real projects, and ALL meaningful technical achievements, technologies, architectures, datasets, frameworks, tools, implementation details, and project depth from the original resume. Do not summarize projects by removing technical details. The optimized resume must retain at least 90% of the technical information in the original resume. Never invent fake jobs, degrees, certifications, companies, years of experience, technologies, achievements, or unsupported skills. Rewrite only to improve wording, ATS keyword coverage, readability, and impact statements while preserving technical specificity. Optimized skills must only include skills supported by the CV. Unsupported job keywords may appear only in atsKeywordsToAdd and must be phrased as truthful additions if applicable. Before finalizing, compare originalResume and optimizedResume and flag removed technologies, frameworks, datasets, certifications, projects, and achievements in technicalPreservationCheck.",
      input: careerPrompt(input)
    });

    return NextResponse.json({
      cvOptimizer: {
        ...output.cvOptimizer,
        fullResumeRewrite: {
          ...output.cvOptimizer.fullResumeRewrite,
          originalResume: input.cvText
        }
      }
    });
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not optimize the CV.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
