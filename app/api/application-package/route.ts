import { NextResponse } from "next/server";
import { createStructuredResponse } from "@/lib/openai";
import { careerPrompt, clampScore, normalizeDateValue, readCareerFormData, validateCareerInput } from "@/lib/routeInput";

type ApplicationOutput = {
  applicationPackage: {
    tailoredCvBullets: string[];
    coverLetter: string;
    linkedInRecruiterMessage: string;
    followUpEmail: string;
    shortApplicationAnswers: {
      whyInterested: string;
      whyGoodFit: string;
      tellUsAboutYourself: string;
      challengingProject: string;
      leadershipExperience: string;
      whyShouldWeHireYou: string;
    };
  };
  trackerData: {
    company: string;
    role: string;
    jobLink: string;
    matchScore: number;
    recommendation: "Strong Apply" | "Apply" | "Stretch" | "Not Recommended";
    status: "Drafted" | "Applied" | "Followed Up" | "Interview" | "Rejected" | "Offer";
    dateApplied: string;
    followUpDate: string;
    notes: string;
    generatedCvVersion: string;
    generatedCoverLetter: string;
  };
};

const applicationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    applicationPackage: {
      type: "object",
      additionalProperties: false,
      properties: {
        tailoredCvBullets: { type: "array", items: { type: "string" } },
        coverLetter: { type: "string" },
        linkedInRecruiterMessage: { type: "string" },
        followUpEmail: { type: "string" },
        shortApplicationAnswers: {
          type: "object",
          additionalProperties: false,
          properties: {
            whyInterested: { type: "string" },
            whyGoodFit: { type: "string" },
            tellUsAboutYourself: { type: "string" },
            challengingProject: { type: "string" },
            leadershipExperience: { type: "string" },
            whyShouldWeHireYou: { type: "string" }
          },
          required: [
            "whyInterested",
            "whyGoodFit",
            "tellUsAboutYourself",
            "challengingProject",
            "leadershipExperience",
            "whyShouldWeHireYou"
          ]
        }
      },
      required: ["tailoredCvBullets", "coverLetter", "linkedInRecruiterMessage", "followUpEmail", "shortApplicationAnswers"]
    },
    trackerData: {
      type: "object",
      additionalProperties: false,
      properties: {
        company: { type: "string" },
        role: { type: "string" },
        jobLink: { type: "string" },
        matchScore: { type: "integer" },
        recommendation: { type: "string", enum: ["Strong Apply", "Apply", "Stretch", "Not Recommended"] },
        status: { type: "string", enum: ["Drafted", "Applied", "Followed Up", "Interview", "Rejected", "Offer"] },
        dateApplied: { type: "string" },
        followUpDate: { type: "string" },
        notes: { type: "string" },
        generatedCvVersion: { type: "string" },
        generatedCoverLetter: { type: "string" }
      },
      required: [
        "company",
        "role",
        "jobLink",
        "matchScore",
        "recommendation",
        "status",
        "dateApplied",
        "followUpDate",
        "notes",
        "generatedCvVersion",
        "generatedCoverLetter"
      ]
    }
  },
  required: ["applicationPackage", "trackerData"]
} as const;

export async function POST(request: Request) {
  const input = await readCareerFormData(request);
  const error = validateCareerInput(input);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const output = await createStructuredResponse<ApplicationOutput>({
      name: "application_package",
      schema: applicationSchema,
      instructions:
        "Generate application package output only: tailored CV bullets, cover letter, LinkedIn recruiter message, follow-up email, short application answers, and tracker data. Short answers must cover: tell us about yourself, why interested, why good fit, challenging project, leadership experience, and why should we hire you. Never invent fake experience, companies, degrees, years, achievements, leadership, projects, or unsupported skills. If leadership evidence is weak, frame it honestly around collaboration, ownership, mentoring, or initiative that exists in the CV. Use empty strings for unknown dates. generatedCvVersion must be a useful CV excerpt containing the improved summary and tailored bullets, not a version label.",
      input: careerPrompt(input)
    });

    const matchScore = clampScore(output.trackerData.matchScore);
    return NextResponse.json({
      ...output,
      trackerData: {
        ...output.trackerData,
        company: output.trackerData.company || input.company || "Unknown company",
        role: output.trackerData.role || input.role || "Untitled role",
        jobLink: output.trackerData.jobLink || input.jobLink,
        matchScore,
        status: output.trackerData.status || "Drafted",
        dateApplied: normalizeDateValue(output.trackerData.dateApplied),
        followUpDate: normalizeDateValue(output.trackerData.followUpDate),
        generatedCoverLetter: output.applicationPackage.coverLetter
      },
      matchScore,
      score: matchScore,
      company: output.trackerData.company || input.company || "Unknown company",
      role: output.trackerData.role || input.role || "Untitled role",
      tailoredBullets: output.applicationPackage.tailoredCvBullets,
      coverLetter: output.applicationPackage.coverLetter,
      recruiterMessage: output.applicationPackage.linkedInRecruiterMessage
    });
  } catch (routeError) {
    const message = routeError instanceof Error ? routeError.message : "Could not generate the application package.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
