import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";
import { careerPrompt, clampScore, readCareerFormData, validateCareerInput } from "@/lib/routeInput";

type AnalyzeOutput = {
  candidateProfile: {
    targetRoles: string[];
    skills: string[];
    experienceLevel: string;
    yearsOfExperience: number;
    education: string[];
    projects: string[];
    weakSections: string[];
    missingImportantDetails: string[];
  };
  cvAnalysis: {
    atsScore: number;
    readabilityScore: number;
    keywordCoverage: number;
    missingImportantDetails: string[];
  };
  jobMatch: {
    overallMatchScore: number;
    skillsMatchScore: number;
    experienceMatchScore: number;
    educationMatchScore: number;
    keywordMatchScore: number;
    missingSkills: string[];
    matchedSkills: string[];
    redFlags: string[];
    honestRecommendation: "Strong Apply" | "Apply" | "Stretch" | "Not Recommended";
    recommendationReason: string;
  };
};

const analyzeSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    candidateProfile: {
      type: "object",
      additionalProperties: false,
      properties: {
        targetRoles: { type: "array", items: { type: "string" } },
        skills: { type: "array", items: { type: "string" } },
        experienceLevel: { type: "string" },
        yearsOfExperience: { type: "number" },
        education: { type: "array", items: { type: "string" } },
        projects: { type: "array", items: { type: "string" } },
        weakSections: { type: "array", items: { type: "string" } },
        missingImportantDetails: { type: "array", items: { type: "string" } }
      },
      required: ["targetRoles", "skills", "experienceLevel", "yearsOfExperience", "education", "projects", "weakSections", "missingImportantDetails"]
    },
    cvAnalysis: {
      type: "object",
      additionalProperties: false,
      properties: {
        atsScore: { type: "integer" },
        readabilityScore: { type: "integer" },
        keywordCoverage: { type: "integer" },
        missingImportantDetails: { type: "array", items: { type: "string" } }
      },
      required: ["atsScore", "readabilityScore", "keywordCoverage", "missingImportantDetails"]
    },
    jobMatch: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallMatchScore: { type: "integer" },
        skillsMatchScore: { type: "integer" },
        experienceMatchScore: { type: "integer" },
        educationMatchScore: { type: "integer" },
        keywordMatchScore: { type: "integer" },
        missingSkills: { type: "array", items: { type: "string" } },
        matchedSkills: { type: "array", items: { type: "string" } },
        redFlags: { type: "array", items: { type: "string" } },
        honestRecommendation: { type: "string", enum: ["Strong Apply", "Apply", "Stretch", "Not Recommended"] },
        recommendationReason: { type: "string" }
      },
      required: [
        "overallMatchScore",
        "skillsMatchScore",
        "experienceMatchScore",
        "educationMatchScore",
        "keywordMatchScore",
        "missingSkills",
        "matchedSkills",
        "redFlags",
        "honestRecommendation",
        "recommendationReason"
      ]
    }
  },
  required: ["candidateProfile", "cvAnalysis", "jobMatch"]
} as const;

export async function POST(request: Request) {
  const input = await readCareerFormData(request);
  const error = validateCareerInput(input);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const analysis = await createStructuredResponse<AnalyzeOutput>({
      name: "career_analyze",
      schema: analyzeSchema,
      instructions:
        "You are a serious AI career assistant for students and fresh graduates applying to internships, junior tech roles, data roles, AI/ML roles, and business analyst roles. Return CV review and job match analysis only. Be honest. Do not invent experience, companies, degrees, dates, achievements, or skills.",
      input: careerPrompt(input)
    });

    return NextResponse.json({
      ...analysis,
      cvAnalysis: {
        ...analysis.cvAnalysis,
        atsScore: clampScore(analysis.cvAnalysis.atsScore),
        readabilityScore: clampScore(analysis.cvAnalysis.readabilityScore),
        keywordCoverage: clampScore(analysis.cvAnalysis.keywordCoverage)
      },
      jobMatch: {
        ...analysis.jobMatch,
        overallMatchScore: clampScore(analysis.jobMatch.overallMatchScore),
        skillsMatchScore: clampScore(analysis.jobMatch.skillsMatchScore),
        experienceMatchScore: clampScore(analysis.jobMatch.experienceMatchScore),
        educationMatchScore: clampScore(analysis.jobMatch.educationMatchScore),
        keywordMatchScore: clampScore(analysis.jobMatch.keywordMatchScore)
      },
      matchScore: clampScore(analysis.jobMatch.overallMatchScore),
      score: clampScore(analysis.jobMatch.overallMatchScore),
      missingSkills: analysis.jobMatch.missingSkills,
      matchedSkills: analysis.jobMatch.matchedSkills,
      company: input.company || "Unknown company",
      role: input.role || "Untitled role",
      cvExcerpt: input.cvText.slice(0, 1200),
      jobDescription: input.jobDescription
    });
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not analyze this application.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
