import { extractCvText } from "@/lib/cvText";

export type CareerRouteInput = {
  cvText: string;
  jobDescription: string;
  company: string;
  role: string;
  jobLink: string;
};

export async function readCareerFormData(request: Request): Promise<CareerRouteInput> {
  const formData = await request.formData();
  const file = formData.get("cvFile");
  const pastedCv = String(formData.get("cvText") || "");
  const cvText = await extractCvText(file instanceof File ? file : null, pastedCv);

  return {
    cvText: cvText.trim(),
    jobDescription: String(formData.get("jobDescription") || "").trim(),
    company: String(formData.get("company") || ""),
    role: String(formData.get("role") || ""),
    jobLink: String(formData.get("jobLink") || "")
  };
}

export function validateCareerInput(input: CareerRouteInput) {
  if (!input.jobDescription) {
    return "Paste a job description before analyzing.";
  }

  if (!input.cvText) {
    return "Upload a CV or paste CV text first.";
  }

  return "";
}

export function careerPrompt(input: CareerRouteInput) {
  return `Company field: ${input.company || "Not provided"}
Role field: ${input.role || "Not provided"}
Job link: ${input.jobLink || "Not provided"}

CV:
${input.cvText.slice(0, 24000)}

Job description:
${input.jobDescription.slice(0, 18000)}`;
}

export function clampScore(value: number) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}

export function normalizeDateValue(value: string) {
  if (!value || /not provided|not listed|n\/a/i.test(value)) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}
