"use client";

import {
  BriefcaseBusiness,
  ClipboardCopy,
  FileText,
  GraduationCap,
  LoaderCircle,
  MessageSquareText,
  Save,
  Send,
  Sparkles,
  Target,
  UploadCloud,
  UserRoundSearch
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Recommendation = "Strong Apply" | "Apply" | "Stretch" | "Not Recommended";
type TrackerStatus = "Drafted" | "Applied" | "Followed Up" | "Interview" | "Rejected" | "Offer";
type TabId = "cv" | "match" | "roadmap" | "optimizer" | "package" | "interview" | "tracker";
type ProgressStatus = "pending" | "running" | "done" | "error";

type CareerAnalysis = {
  matchScore: number;
  score?: number;
  company: string;
  role: string;
  cvExcerpt: string;
  jobDescription: string;
  missingSkills?: string[];
  matchedSkills?: string[];
  tailoredBullets?: string[];
  coverLetter?: string;
  recruiterMessage?: string;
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
    honestRecommendation: Recommendation;
    recommendationReason: string;
  };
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
  cvOptimizer: {
    improvedProfessionalSummary: string;
    optimizedSkillsSection: string[];
    rewrittenProjectBullets: string[];
    rewrittenExperienceBullets: string[];
    atsKeywordsToAdd: string[];
    beforeAfterComparison: Array<{
      before: string;
      after: string;
      explanation: string;
    }>;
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
  trackerData: {
    company: string;
    role: string;
    jobLink: string;
    matchScore: number;
    recommendation: Recommendation;
    status: TrackerStatus;
    dateApplied: string;
    followUpDate: string;
    notes: string;
    generatedCvVersion: string;
    generatedCoverLetter: string;
  };
};

type SavedApplication = {
  id: string;
  company: string | null;
  role: string | null;
  score: number;
  status: string;
  recommendation?: string | null;
  follow_up_date?: string | null;
};

type InterviewEvaluation = {
  question: string;
  answer: string;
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

type ProgressStep = {
  key: string;
  label: string;
  status: ProgressStatus;
};

type FeedbackForm = {
  mostUseful: string;
  leastUseful: string;
  confusing: string;
  regularUseFeature: string;
  bugs: string;
};

const tabs: Array<{ id: TabId; label: string }> = [
  { id: "cv", label: "CV Review" },
  { id: "match", label: "Job Match" },
  { id: "roadmap", label: "Roadmap" },
  { id: "optimizer", label: "CV Optimizer" },
  { id: "package", label: "Application Package" },
  { id: "interview", label: "Interview Prep" },
  { id: "tracker", label: "Tracker" }
];

const statuses: TrackerStatus[] = ["Drafted", "Applied", "Followed Up", "Interview", "Rejected", "Offer"];
const progressTemplate: ProgressStep[] = [
  { key: "cv", label: "Analyzing CV...", status: "pending" },
  { key: "match", label: "Matching Job...", status: "pending" },
  { key: "optimizer", label: "Optimizing Resume...", status: "pending" },
  { key: "package", label: "Generating Application Package...", status: "pending" },
  { key: "roadmap", label: "Creating Learning Roadmap...", status: "pending" },
  { key: "interview", label: "Generating Interview Questions...", status: "pending" }
];
const emptyFeedback: FeedbackForm = {
  mostUseful: "",
  leastUseful: "",
  confusing: "",
  regularUseFeature: "",
  bugs: ""
};

export default function Home() {
  const [cvText, setCvText] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jobLink, setJobLink] = useState("");
  const [analysis, setAnalysis] = useState<CareerAnalysis | null>(null);
  const [tracker, setTracker] = useState<SavedApplication[]>([]);
  const [configured, setConfigured] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("cv");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [progressSteps, setProgressSteps] = useState<ProgressStep[]>([]);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState<FeedbackForm>(emptyFeedback);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const readiness = useMemo(() => {
    const cvReady = Boolean(cvText.trim() || cvFile);
    const jdReady = Boolean(jobDescription.trim());
    return { cvReady, jdReady, ready: cvReady && jdReady };
  }, [cvFile, cvText, jobDescription]);

  useEffect(() => {
    refreshTracker();
  }, []);

  async function refreshTracker() {
    fetch("/api/applications")
      .then((response) => response.json())
      .then((data) => {
        setTracker(data.applications || []);
        setConfigured(Boolean(data.configured));
      })
      .catch(() => setConfigured(false));
  }

  function buildCareerFormData() {
    const formData = new FormData();
    if (cvFile) formData.append("cvFile", cvFile);
    formData.append("cvText", cvText);
    formData.append("jobDescription", jobDescription);
    formData.append("company", company);
    formData.append("role", role);
    formData.append("jobLink", jobLink);
    return formData;
  }

  function setStepStatus(keys: string[], status: ProgressStatus) {
    setProgressSteps((steps) => steps.map((step) => (keys.includes(step.key) ? { ...step, status } : step)));
  }

  function friendlyError(path?: string) {
    if (path === "/api/analyze") return "Failed to analyze resume. Please try again.";
    if (path === "/api/skill-roadmap") return "Failed to create learning roadmap. Please try again.";
    if (path === "/api/optimize-cv") return "Failed to optimize resume. Please try again.";
    if (path === "/api/application-package") return "Failed to generate application package. Please try again.";
    if (path === "/api/interview-prep") return "Failed to generate interview questions. Please try again.";
    return "OpenAI request failed. Please try again in a moment.";
  }

  async function readJson(response: Response) {
    try {
      return await response.json();
    } catch {
      return {};
    }
  }

  async function postCareerRoute(path: string) {
    const response = await fetch(path, {
      method: "POST",
      body: buildCareerFormData()
    });
    const data = await readJson(response);

    if (!response.ok) {
      throw new Error(friendlyError(path));
    }

    return data;
  }

  async function runTrackedRoute(path: string, stepKeys: string[]) {
    setStepStatus(stepKeys, "running");
    try {
      const data = await postCareerRoute(path);
      setStepStatus(stepKeys, "done");
      return data;
    } catch (routeError) {
      setStepStatus(stepKeys, "error");
      throw routeError;
    }
  }

  async function runAnalysis() {
    if (loading) return;
    if (!readiness.cvReady) {
      setErrorMessage("Resume upload failed. Please upload a resume or paste resume text.");
      return;
    }
    if (!readiness.jdReady) {
      setErrorMessage("Job description is required.");
      return;
    }

    setNotice("");
    setErrorMessage("");
    setLoading(true);
    setAnalysis(null);
    setProgressSteps(progressTemplate);

    try {
      const routeResults = await Promise.allSettled([
        runTrackedRoute("/api/analyze", ["cv", "match"]),
        runTrackedRoute("/api/skill-roadmap", ["roadmap"]),
        runTrackedRoute("/api/optimize-cv", ["optimizer"]),
        runTrackedRoute("/api/application-package", ["package"]),
        runTrackedRoute("/api/interview-prep", ["interview"])
      ]);
      const failedRoute = routeResults.find((result) => result.status === "rejected");
      if (failedRoute?.status === "rejected") throw failedRoute.reason;

      const [analysisData, roadmapData, optimizerData, packageData, interviewData] = routeResults.map((result) => {
        if (result.status === "fulfilled") return result.value;
        return {};
      });
      const merged: CareerAnalysis = {
        ...analysisData,
        ...roadmapData,
        ...optimizerData,
        ...packageData,
        ...interviewData,
        matchScore: analysisData.jobMatch.overallMatchScore,
        company: packageData.trackerData.company || analysisData.company,
        role: packageData.trackerData.role || analysisData.role,
        cvExcerpt: analysisData.cvExcerpt,
        jobDescription: analysisData.jobDescription,
        missingSkills: analysisData.jobMatch.missingSkills,
        matchedSkills: analysisData.jobMatch.matchedSkills,
        tailoredBullets: packageData.applicationPackage.tailoredCvBullets,
        coverLetter: packageData.applicationPackage.coverLetter,
        recruiterMessage: packageData.applicationPackage.linkedInRecruiterMessage,
        trackerData: {
          ...packageData.trackerData,
          matchScore: analysisData.jobMatch.overallMatchScore,
          recommendation: analysisData.jobMatch.honestRecommendation
        }
      };

      setAnalysis(merged);
      setCompany(merged.trackerData.company);
      setRole(merged.trackerData.role);
      setJobLink(merged.trackerData.jobLink || jobLink);
      setActiveTab("match");
      setNotice("Career analysis generated.");
    } catch (routeError) {
      setErrorMessage(routeError instanceof Error ? routeError.message : "OpenAI request failed. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runAnalysis();
  }

  async function saveApplication() {
    if (!analysis) return;
    setSaving(true);
    setNotice("");
    setErrorMessage("");

    const payload = {
      ...analysis,
      trackerData: {
        ...analysis.trackerData,
        company,
        role,
        jobLink
      }
    };

    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await readJson(response);
    setSaving(false);

    if (!response.ok) {
      setErrorMessage("Failed to save application. Please try again.");
      return;
    }

    setNotice("Saved to tracker.");
    refreshTracker();
  }

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
    setNotice("Copied.");
  }

  function updateFeedback(field: keyof FeedbackForm, value: string) {
    setFeedbackForm((current) => ({ ...current, [field]: value }));
  }

  function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let stored: Array<FeedbackForm & { submittedAt: string }> = [];
    try {
      stored = JSON.parse(localStorage.getItem("jobApplicationAgentFeedback") || "[]");
      if (!Array.isArray(stored)) stored = [];
    } catch {
      stored = [];
    }
    stored.push({ ...feedbackForm, submittedAt: new Date().toISOString() });
    localStorage.setItem("jobApplicationAgentFeedback", JSON.stringify(stored));
    setFeedbackForm(emptyFeedback);
    setFeedbackSuccess(true);
  }

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Job Application Agent</p>
          <h1>Optimize your CV, measure fit, and prepare for interviews.</h1>
        </div>
      </section>

      <form className="workspace" onSubmit={analyze}>
        <section className="inputPane">
          <div className="paneHeader">
            <FileText size={20} />
            <h2>CV</h2>
            <span className={readiness.cvReady ? "status ready" : "status"}>{readiness.cvReady ? "Ready" : "Needed"}</span>
          </div>
          <label className="uploadBox">
            <UploadCloud size={24} />
            <span>{cvFile ? cvFile.name : "Upload PDF, DOCX, or TXT"}</span>
            <input
              type="file"
              accept=".pdf,.docx,.txt,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                const file = event.target.files?.[0] || null;
                const validFile = !file || /\.(pdf|docx|txt)$/i.test(file.name);
                setCvFile(validFile ? file : null);
                setErrorMessage(validFile ? "" : "Resume upload failed. Please upload a PDF, DOCX, or TXT file.");
                setAnalysis(null);
              }}
            />
          </label>
          <textarea
            value={cvText}
            onChange={(event) => {
              setCvText(event.target.value);
              setAnalysis(null);
            }}
            placeholder="Or paste CV text here..."
            rows={11}
          />
        </section>

        <section className="inputPane">
          <div className="paneHeader">
            <BriefcaseBusiness size={20} />
            <h2>Job Description</h2>
            <span className={readiness.jdReady ? "status ready" : "status"}>{readiness.jdReady ? "Ready" : "Needed"}</span>
          </div>
          <div className="fields">
            <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company" />
            <input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Role" />
          </div>
          <input className="fullField" value={jobLink} onChange={(event) => setJobLink(event.target.value)} placeholder="Job link" />
          <textarea
            value={jobDescription}
            onChange={(event) => {
              setJobDescription(event.target.value);
              setAnalysis(null);
            }}
            placeholder="Paste the job description..."
            rows={12}
          />
          <button type="submit" className="primaryButton" disabled={loading}>
            {loading ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
            {loading ? "Working..." : "Analyze & Optimize"}
          </button>
          {notice ? <p className="notice">{notice}</p> : null}
          {errorMessage ? <ErrorBanner message={errorMessage} retry={readiness.ready ? runAnalysis : undefined} disabled={loading} /> : null}
          {loading ? <ProgressList steps={progressSteps} /> : null}
        </section>
      </form>

      <section className="tabsPanel">
        <nav className="tabs" aria-label="Career assistant sections">
          {tabs.map((tab) => (
            <button key={tab.id} type="button" className={activeTab === tab.id ? "tab active" : "tab"} onClick={() => setActiveTab(tab.id)}>
              {tab.label}
            </button>
          ))}
        </nav>

        {!analysis && activeTab !== "tracker" ? (
          <section className="emptyState">
            <UserRoundSearch size={34} />
            <p>Upload a CV and paste a job description to generate structured CV review, job match, optimization, application assets, and interview prep.</p>
          </section>
        ) : null}

        {analysis && activeTab === "cv" ? <CvReview analysis={analysis} /> : null}
        {analysis && activeTab === "match" ? <JobMatch analysis={analysis} /> : null}
        {analysis && activeTab === "roadmap" ? <MissingSkillsRoadmap analysis={analysis} /> : null}
        {analysis && activeTab === "optimizer" ? <CvOptimizer analysis={analysis} copyText={copyText} /> : null}
        {analysis && activeTab === "package" ? <ApplicationPackage analysis={analysis} copyText={copyText} /> : null}
        {analysis && activeTab === "interview" ? <InterviewPrep analysis={analysis} /> : null}
        {activeTab === "tracker" ? (
          <Tracker
            analysis={analysis}
            tracker={tracker}
            configured={configured}
            saving={saving}
            saveApplication={saveApplication}
            company={company}
            role={role}
            jobLink={jobLink}
            setCompany={setCompany}
            setRole={setRole}
            setJobLink={setJobLink}
          />
        ) : null}
      </section>
      <button type="button" className="feedbackButton" onClick={() => {
        setFeedbackOpen(true);
        setFeedbackSuccess(false);
      }}>
        Feedback
      </button>
      {feedbackOpen ? (
        <FeedbackModal
          form={feedbackForm}
          success={feedbackSuccess}
          updateFeedback={updateFeedback}
          submitFeedback={submitFeedback}
          close={() => setFeedbackOpen(false)}
        />
      ) : null}
      <footer className="disclaimer">
        AI-generated outputs may contain mistakes. Always review resumes, cover letters, interview answers, and application materials before submitting them.
      </footer>
    </main>
  );
}

function ProgressList({ steps }: { steps: ProgressStep[] }) {
  return (
    <div className="progressList" aria-live="polite">
      {steps.map((step) => (
        <div className={`progressItem ${step.status}`} key={step.key}>
          {step.status === "running" ? <LoaderCircle className="spin" size={15} /> : <span className="progressDot" />}
          <span>{step.label}</span>
        </div>
      ))}
    </div>
  );
}

function ErrorBanner({ message, retry, disabled = false }: { message: string; retry?: () => void; disabled?: boolean }) {
  return (
    <div className="errorBanner" role="alert">
      <span>{message}</span>
      {retry ? (
        <button type="button" className="secondaryButton" disabled={disabled} onClick={retry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

function FeedbackModal({
  form,
  success,
  updateFeedback,
  submitFeedback,
  close
}: {
  form: FeedbackForm;
  success: boolean;
  updateFeedback: (field: keyof FeedbackForm, value: string) => void;
  submitFeedback: (event: FormEvent<HTMLFormElement>) => void;
  close: () => void;
}) {
  return (
    <div className="modalOverlay" role="dialog" aria-modal="true" aria-labelledby="feedbackTitle">
      <form className="feedbackModal" onSubmit={submitFeedback}>
        <div className="paneHeader">
          <MessageSquareText size={18} />
          <h2 id="feedbackTitle">Feedback</h2>
          <button type="button" className="iconButton" onClick={close} title="Close feedback">
            x
          </button>
        </div>
        {success ? <p className="successMessage">Thanks. Your feedback was saved locally.</p> : null}
        <label>
          <span>Most useful feature?</span>
          <textarea value={form.mostUseful} onChange={(event) => updateFeedback("mostUseful", event.target.value)} rows={2} />
        </label>
        <label>
          <span>Least useful feature?</span>
          <textarea value={form.leastUseful} onChange={(event) => updateFeedback("leastUseful", event.target.value)} rows={2} />
        </label>
        <label>
          <span>What was confusing or difficult to use?</span>
          <textarea value={form.confusing} onChange={(event) => updateFeedback("confusing", event.target.value)} rows={3} />
        </label>
        <label>
          <span>What feature would make you use this regularly?</span>
          <textarea value={form.regularUseFeature} onChange={(event) => updateFeedback("regularUseFeature", event.target.value)} rows={3} />
        </label>
        <label>
          <span>Any bugs or issues?</span>
          <textarea value={form.bugs} onChange={(event) => updateFeedback("bugs", event.target.value)} rows={3} />
        </label>
        <button type="submit" className="primaryButton">Submit Feedback</button>
      </form>
    </div>
  );
}

function CvReview({ analysis }: { analysis: CareerAnalysis }) {
  return (
    <div className="sectionGrid">
      <ScoreCard label="ATS Score" value={analysis.cvAnalysis.atsScore} />
      <ScoreCard label="Readability" value={analysis.cvAnalysis.readabilityScore} />
      <ScoreCard label="Keyword Coverage" value={analysis.cvAnalysis.keywordCoverage} />
      <InfoPanel title="Candidate Profile" icon={<UserRoundSearch size={18} />}>
        <Definition label="Target roles" value={analysis.candidateProfile.targetRoles.join(", ")} />
        <Definition label="Skills" value={analysis.candidateProfile.skills.join(", ")} />
        <Definition label="Experience" value={`${analysis.candidateProfile.yearsOfExperience} years · ${analysis.candidateProfile.experienceLevel}`} />
        <Definition label="Education" value={analysis.candidateProfile.education.join(", ") || "Not listed"} />
      </InfoPanel>
      <ListPanel title="Projects" items={analysis.candidateProfile.projects} />
      <ListPanel title="Weak Sections" items={analysis.candidateProfile.weakSections} />
      <ListPanel title="Missing Important Details" items={analysis.cvAnalysis.missingImportantDetails} />
    </div>
  );
}

function JobMatch({ analysis }: { analysis: CareerAnalysis }) {
  return (
    <div className="sectionGrid">
      <ScoreCard label="Overall Match" value={analysis.jobMatch.overallMatchScore} />
      <ScoreCard label="Skills Match" value={analysis.jobMatch.skillsMatchScore} />
      <ScoreCard label="Experience Match" value={analysis.jobMatch.experienceMatchScore} />
      <ScoreCard label="Education Match" value={analysis.jobMatch.educationMatchScore} />
      <ScoreCard label="Keyword Match" value={analysis.jobMatch.keywordMatchScore} />
      <InfoPanel title="Recommendation" icon={<Target size={18} />}>
        <div className={`recommendation rec${analysis.jobMatch.honestRecommendation.replace(/\s/g, "")}`}>
          {analysis.jobMatch.honestRecommendation}
        </div>
        <p>{analysis.jobMatch.recommendationReason}</p>
      </InfoPanel>
      <ListPanel title="Matched Skills" items={analysis.jobMatch.matchedSkills} />
      <ListPanel title="Missing Skills" items={analysis.jobMatch.missingSkills} />
      <ListPanel title="Red Flags" items={analysis.jobMatch.redFlags} />
    </div>
  );
}

function MissingSkillsRoadmap({ analysis }: { analysis: CareerAnalysis }) {
  return (
    <div className="sectionGrid">
      <InfoPanel title="Roadmap Overview" icon={<Target size={18} />}>
        <p>{analysis.missingSkillsRoadmap.overview}</p>
      </InfoPanel>
      {analysis.missingSkillsRoadmap.skills.map((skill) => (
        <section className="panel" key={skill.skill}>
          <div className="paneHeader">
            <Sparkles size={18} />
            <h2>{skill.skill}</h2>
            <span className={`priority priority${skill.priority}`}>{skill.priority}</span>
          </div>
          <Definition label="Estimated score improvement" value={`${skill.estimatedMatchScoreImpact}%`} />
          <Definition label="Learning time" value={skill.estimatedLearningTime} />
          <Definition label="Why it matters" value={skill.whyItMatters} />
          <ListPanelContent title="Milestones" items={skill.milestones} />
          <ListPanelContent title="Practice projects" items={skill.practiceProjects} />
          <Definition label="Proof to add to CV" value={skill.proofToAddToCv} />
        </section>
      ))}
    </div>
  );
}

function CvOptimizer({ analysis, copyText }: { analysis: CareerAnalysis; copyText: (value: string) => void }) {
  const rewrite = analysis.cvOptimizer.fullResumeRewrite;

  return (
    <div className="sectionGrid">
      <ScoreCard label="ATS Before" value={rewrite.atsScoreBefore} />
      <ScoreCard label="ATS After" value={rewrite.atsScoreAfter} />
      <ScoreCard label="Technical Retention" value={rewrite.technicalPreservationCheck.estimatedTechnicalRetentionPercent} />
      <InfoPanel title="Full Resume Rewrite" icon={<FileText size={18} />}>
        <p className="note">Copy these optimized sections into your existing CV template.</p>
        <div className="actionRow">
          <button type="button" className="secondaryButton" onClick={() => copyText(rewrite.optimizedResume)}>
            <ClipboardCopy size={16} />
            Copy Full Optimized Resume
          </button>
        </div>
        <div className="resumeCompare">
          <article>
            <h3>Original Resume</h3>
            <pre>{rewrite.originalResume}</pre>
          </article>
          <article>
            <h3>Optimized Resume</h3>
            <pre>{rewrite.optimizedResume}</pre>
          </article>
        </div>
      </InfoPanel>
      <InfoPanel title="Technical Preservation Validation" icon={<Target size={18} />}>
        <Definition label="Retention target" value="Optimized resume should retain at least 90% of original technical information." />
        <Definition label="Estimated retention" value={`${rewrite.technicalPreservationCheck.estimatedTechnicalRetentionPercent}%`} />
        <ListPanelContent title="Removed technologies" items={rewrite.technicalPreservationCheck.removedTechnologies} />
        <ListPanelContent title="Removed frameworks" items={rewrite.technicalPreservationCheck.removedFrameworks} />
        <ListPanelContent title="Removed datasets" items={rewrite.technicalPreservationCheck.removedDatasets} />
        <ListPanelContent title="Removed certifications" items={rewrite.technicalPreservationCheck.removedCertifications} />
        <ListPanelContent title="Removed projects" items={rewrite.technicalPreservationCheck.removedProjects} />
        <ListPanelContent title="Removed achievements" items={rewrite.technicalPreservationCheck.removedAchievements} />
        <ListPanelContent title="Validation warnings" items={rewrite.technicalPreservationCheck.validationWarnings} />
      </InfoPanel>
      <ListPanel title="Resume Rewrite Improvements" items={rewrite.improvementExplanation} />
      <TextPanel title="Professional Summary" text={analysis.cvOptimizer.improvedProfessionalSummary} copyText={copyText} />
      <CopyListPanel title="Skills" items={analysis.cvOptimizer.optimizedSkillsSection} copyText={copyText} />
      <CopyListPanel title="Experience Bullets" items={analysis.cvOptimizer.rewrittenExperienceBullets} copyText={copyText} />
      <CopyListPanel title="Project Bullets" items={analysis.cvOptimizer.rewrittenProjectBullets} copyText={copyText} />
      <ListPanel title="ATS Keywords To Add" items={analysis.cvOptimizer.atsKeywordsToAdd} />
      <InfoPanel title="Before / After" icon={<FileText size={18} />}>
        {analysis.cvOptimizer.beforeAfterComparison.map((item, index) => (
          <article className="comparison" key={`${item.before}-${index}`}>
            <strong>Before</strong>
            <p>{item.before}</p>
            <strong>After</strong>
            <p>{item.after}</p>
            <span>{item.explanation}</span>
          </article>
        ))}
      </InfoPanel>
      <ListPanel title="What Changed And Why" items={analysis.cvOptimizer.changeExplanation} />
    </div>
  );
}

function ApplicationPackage({ analysis, copyText }: { analysis: CareerAnalysis; copyText: (value: string) => void }) {
  const answers = analysis.applicationPackage.shortApplicationAnswers;

  return (
    <div className="sectionGrid">
      <ListPanel title="Tailored CV Bullet Points" items={analysis.applicationPackage.tailoredCvBullets} />
      <TextPanel title="Cover Letter" text={analysis.applicationPackage.coverLetter} copyText={copyText} />
      <TextPanel title="LinkedIn Recruiter Message" text={analysis.applicationPackage.linkedInRecruiterMessage} copyText={copyText} />
      <TextPanel title="Follow-up Email" text={analysis.applicationPackage.followUpEmail} copyText={copyText} />
      <InfoPanel title="Short Application Answers" icon={<MessageSquareText size={18} />}>
        <CopyAnswer label="Tell us about yourself" value={answers.tellUsAboutYourself} copyText={copyText} />
        <CopyAnswer label="Why are you interested in this role?" value={answers.whyInterested} copyText={copyText} />
        <CopyAnswer label="Why are you a good fit?" value={answers.whyGoodFit} copyText={copyText} />
        <CopyAnswer label="Describe a challenging project" value={answers.challengingProject} copyText={copyText} />
        <CopyAnswer label="Describe a leadership experience" value={answers.leadershipExperience} copyText={copyText} />
        <CopyAnswer label="Why should we hire you?" value={answers.whyShouldWeHireYou} copyText={copyText} />
      </InfoPanel>
    </div>
  );
}

function InterviewPrep({ analysis }: { analysis: CareerAnalysis }) {
  const questions = [
    ...analysis.interviewPrep.likelyInterviewQuestions,
    ...analysis.interviewPrep.technicalQuestions,
    ...analysis.interviewPrep.behavioralQuestions
  ];
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answerLength, setAnswerLength] = useState("Medium");
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState("");
  const [evaluations, setEvaluations] = useState<InterviewEvaluation[]>([]);
  const currentQuestion = questions[questionIndex] || "";
  const currentEvaluation = evaluations.find((item) => item.question === currentQuestion);
  const sessionScore = evaluations.length
    ? Math.round(evaluations.reduce((total, item) => total + item.overallScore, 0) / evaluations.length)
    : 0;

  async function evaluateAnswer() {
    if (evaluating) return;
    if (!currentQuestion.trim() || !answer.trim()) {
      setEvaluationError("Please enter an answer before requesting evaluation.");
      return;
    }
    setEvaluationError("");
    setEvaluating(true);

    try {
      const response = await fetch("/api/interview-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQuestion,
          answer,
          requestedLength: answerLength,
          cvExcerpt: analysis.cvExcerpt,
          jobDescription: analysis.jobDescription
        })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setEvaluationError("OpenAI request failed. Please try again in a moment.");
        return;
      }

      const nextEvaluation = {
        question: currentQuestion,
        answer,
        ...data.evaluation
      };
      setEvaluations((items) => [...items.filter((item) => item.question !== currentQuestion), nextEvaluation]);
    } catch {
      setEvaluationError("OpenAI request failed. Please try again in a moment.");
    } finally {
      setEvaluating(false);
    }
  }

  function moveQuestion(direction: number) {
    setQuestionIndex((index) => Math.min(questions.length - 1, Math.max(0, index + direction)));
    setAnswer("");
    setEvaluationError("");
  }

  return (
    <div className="sectionGrid">
      <InfoPanel title="Interview Simulator" icon={<MessageSquareText size={18} />}>
        <Definition label="Session score" value={evaluations.length ? `${sessionScore}% across ${evaluations.length} answer(s)` : "No answers evaluated yet"} />
        <Definition label={`Question ${questionIndex + 1} of ${questions.length}`} value={currentQuestion || "No question generated."} />
        <div className="segmentedControl" aria-label="Target improved answer length">
          {["Short", "Medium", "Long"].map((length) => (
            <button
              type="button"
              key={length}
              className={answerLength === length ? "active" : ""}
              disabled={evaluating}
              onClick={() => setAnswerLength(length)}
            >
              {length}
            </button>
          ))}
        </div>
        <textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Type your interview answer..."
          disabled={evaluating}
          rows={8}
        />
        <div className="actionRow">
          <button type="button" className="secondaryButton" disabled={questionIndex === 0 || evaluating} onClick={() => moveQuestion(-1)}>
            Previous
          </button>
          <button type="button" className="secondaryButton" disabled={questionIndex >= questions.length - 1 || evaluating} onClick={() => moveQuestion(1)}>
            Next
          </button>
          <button type="button" className="primaryButton compactButton" disabled={!answer.trim() || evaluating} onClick={evaluateAnswer}>
            {evaluating ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
            {evaluating ? "Evaluating Answer..." : "Evaluate Answer"}
          </button>
        </div>
        {evaluating ? <p className="inlineProgress"><LoaderCircle className="spin" size={15} /> Evaluating Answer...</p> : null}
        {evaluationError ? <ErrorBanner message={evaluationError} retry={answer.trim() ? evaluateAnswer : undefined} disabled={evaluating} /> : null}
        {currentEvaluation ? (
          <div className="evaluationGrid">
            <ScoreCard label="Relevance" value={currentEvaluation.relevance} />
            <ScoreCard label="Communication" value={currentEvaluation.communication} />
            <ScoreCard label="Technical Depth" value={currentEvaluation.technicalDepth} />
            <ScoreCard label="Confidence" value={currentEvaluation.confidence} />
            <ScoreCard label="Hiring Manager" value={currentEvaluation.hiringManagerScore} />
            <ScoreCard label="Overall" value={currentEvaluation.overallScore} />
            <Definition label="Estimated speaking time" value={currentEvaluation.estimatedSpeakingTime} />
            <Definition label="What the interviewer was looking for" value={currentEvaluation.interviewerLookingFor} />
            <Definition label="Best example from your CV to mention" value={currentEvaluation.bestCvExampleToMention} />
            <ListPanelContent title="Strengths" items={currentEvaluation.strengths} />
            <ListPanelContent title="Red flags" items={currentEvaluation.redFlags} />
            <ListPanelContent title="Improvement suggestions" items={currentEvaluation.improvementSuggestions} />
            <Definition label="Improved answer" value={currentEvaluation.improvedAnswer} />
          </div>
        ) : null}
      </InfoPanel>
      <ListPanel title="Likely Interview Questions" items={analysis.interviewPrep.likelyInterviewQuestions} />
      <ListPanel title="Technical Questions" items={analysis.interviewPrep.technicalQuestions} />
      <ListPanel title="Behavioral Questions" items={analysis.interviewPrep.behavioralQuestions} />
      <InfoPanel title="STAR Answer Drafts" icon={<GraduationCap size={18} />}>
        {analysis.interviewPrep.starAnswerDrafts.map((draft, index) => (
          <article className="starDraft" key={`${draft.question}-${index}`}>
            <h3>{draft.question}</h3>
            <Definition label="Situation" value={draft.situation} />
            <Definition label="Task" value={draft.task} />
            <Definition label="Action" value={draft.action} />
            <Definition label="Result" value={draft.result} />
          </article>
        ))}
      </InfoPanel>
      <ListPanel title="Weak Areas To Study" items={analysis.interviewPrep.weakAreasToStudy} />
      <InfoPanel title="7-Day Prep Plan" icon={<Target size={18} />}>
        {analysis.interviewPrep.sevenDayPrepPlan.map((day) => (
          <article className="planDay" key={day.day}>
            <strong>{day.day}: {day.focus}</strong>
            <ul>
              {day.tasks.map((task) => <li key={task}>{task}</li>)}
            </ul>
          </article>
        ))}
      </InfoPanel>
    </div>
  );
}

function Tracker({
  analysis,
  tracker,
  configured,
  saving,
  saveApplication,
  company,
  role,
  jobLink,
  setCompany,
  setRole,
  setJobLink
}: {
  analysis: CareerAnalysis | null;
  tracker: SavedApplication[];
  configured: boolean;
  saving: boolean;
  saveApplication: () => void;
  company: string;
  role: string;
  jobLink: string;
  setCompany: (value: string) => void;
  setRole: (value: string) => void;
  setJobLink: (value: string) => void;
}) {
  return (
    <div className="sectionGrid">
      <InfoPanel title="Current Application" icon={<BriefcaseBusiness size={18} />}>
        <div className="fields">
          <input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company" />
          <input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Role" />
        </div>
        <input className="fullField" value={jobLink} onChange={(event) => setJobLink(event.target.value)} placeholder="Job link" />
        {analysis ? (
          <>
            <Definition label="Match score" value={`${analysis.jobMatch.overallMatchScore}%`} />
            <Definition label="Recommendation" value={analysis.jobMatch.honestRecommendation} />
            <Definition label="Default status" value={statuses[0]} />
          </>
        ) : (
          <p className="empty">Generate an analysis before saving to the tracker.</p>
        )}
        <button type="button" className="primaryButton" disabled={!analysis || saving} onClick={saveApplication}>
          {saving ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />}
          {saving ? "Saving..." : "Save to Supabase"}
        </button>
        <span className={configured ? "supabase ok" : "supabase inline"}>{configured ? "Supabase connected" : "Supabase not configured"}</span>
      </InfoPanel>
      <InfoPanel title="Saved Applications" icon={<Save size={18} />}>
        {tracker.length ? (
          <div className="trackerRows">
            {tracker.map((item) => (
              <article key={item.id} className="trackerRow">
                <div>
                  <strong>{item.role || "Untitled role"}</strong>
                  <span>{item.company || "Unknown company"} · {item.status}</span>
                  <span>{item.recommendation || "No recommendation"} · Follow-up {item.follow_up_date || "not set"}</span>
                </div>
                <b>{item.score}%</b>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty">Saved applications will appear after Supabase is configured.</p>
        )}
      </InfoPanel>
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <section className="scoreCard">
      <span>{label}</span>
      <strong>{value}%</strong>
      <div className="miniBar"><i style={{ width: `${value}%` }} /></div>
    </section>
  );
}

function InfoPanel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="panel">
      <div className="paneHeader">
        {icon}
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function ListPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <InfoPanel title={title} icon={<Sparkles size={18} />}>
      <ListPanelContent title={title} items={items} hideTitle />
    </InfoPanel>
  );
}

function CopyListPanel({ title, items, copyText }: { title: string; items: string[]; copyText: (value: string) => void }) {
  const content = items.join("\n");

  return (
    <section className="panel">
      <div className="paneHeader">
        <Sparkles size={18} />
        <h2>{title}</h2>
        <button type="button" className="iconButton" disabled={!items.length} onClick={() => copyText(content)} title={`Copy ${title}`}>
          <ClipboardCopy size={16} />
        </button>
      </div>
      <ListPanelContent title={title} items={items} hideTitle />
    </section>
  );
}

function ListPanelContent({ title, items, hideTitle = false }: { title: string; items: string[]; hideTitle?: boolean }) {
  return (
    <div className="listBlock">
      {hideTitle ? null : <h3>{title}</h3>}
      {items.length ? (
        <ul className="cleanList">
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      ) : (
        <p className="empty">None found.</p>
      )}
    </div>
  );
}

function TextPanel({ title, text, copyText }: { title: string; text: string; copyText: (value: string) => void }) {
  return (
    <section className="panel">
      <div className="paneHeader">
        <Send size={18} />
        <h2>{title}</h2>
        <button type="button" className="iconButton" disabled={!text} onClick={() => copyText(text)} title={`Copy ${title}`}>
          <ClipboardCopy size={16} />
        </button>
      </div>
      <pre>{text}</pre>
    </section>
  );
}

function CopyAnswer({ label, value, copyText }: { label: string; value: string; copyText: (value: string) => void }) {
  return (
    <article className="copyAnswer">
      <div className="paneHeader">
        <h3>{label}</h3>
        <button type="button" className="iconButton" disabled={!value} onClick={() => copyText(value)} title={`Copy ${label}`}>
          <ClipboardCopy size={16} />
        </button>
      </div>
      <p>{value || "Not generated."}</p>
    </article>
  );
}

function Definition({ label, value }: { label: string; value: string }) {
  return (
    <div className="definition">
      <span>{label}</span>
      <strong>{value || "Not listed"}</strong>
    </div>
  );
}
