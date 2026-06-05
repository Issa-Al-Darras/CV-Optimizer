import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET() {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ applications: [], configured: false });
  }

  const { data, error } = await supabase
    .from("applications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ applications: data || [], configured: true });
}

export async function POST(request: Request) {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured. Add your project URL and key to .env.local." },
      { status: 400 }
    );
  }

  const payload = await request.json();
  const score = payload.jobMatch?.overallMatchScore ?? payload.matchScore ?? payload.score;
  const trackerData = payload.trackerData || {};
  const applicationPackage = payload.applicationPackage || {};

  const { error } = await supabase.from("applications").insert({
    company: trackerData.company || payload.company,
    role: trackerData.role || payload.role,
    job_link: trackerData.jobLink || payload.jobLink || "",
    job_description: payload.jobDescription,
    cv_excerpt: payload.cvExcerpt,
    score,
    recommendation: trackerData.recommendation || payload.jobMatch?.honestRecommendation || "",
    date_applied: trackerData.dateApplied || null,
    follow_up_date: trackerData.followUpDate || null,
    notes: trackerData.notes || "",
    generated_cv_version: trackerData.generatedCvVersion || applicationPackage.tailoredCvBullets?.join("\n") || "",
    missing_skills: payload.jobMatch?.missingSkills || payload.missingSkills || [],
    tailored_bullets: applicationPackage.tailoredCvBullets || payload.tailoredBullets || [],
    cover_letter: trackerData.generatedCoverLetter || applicationPackage.coverLetter || payload.coverLetter,
    recruiter_message: applicationPackage.linkedInRecruiterMessage || payload.recruiterMessage,
    status: trackerData.status || "Drafted"
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
