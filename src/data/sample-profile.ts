import type { UserProfile } from "@/types";

export const SAMPLE_USER_PROFILE: UserProfile = {
  fullName: "Shivangi Sharma",
  email: "shivangi.demo@example.com",
  resumeFileName: "Shivangi_Sharma_FullStack_Resume.pdf",
  education: {
    institution: "IIT Roorkee",
    degree: "B.Tech",
    fieldOfStudy: "Computer Science & Engineering",
    years: "2023 - 2027",
  },
  hometown: "Delhi NCR",
  currentCity: "Bengaluru",
  pastExperience: [
    {
      role: "Full-Stack Engineering Intern",
      company: "Early-Stage AI SaaS Studio",
      period: "May 2025 - Aug 2025",
      description:
        "Built Next.js + TypeScript workflow dashboards, FastAPI microservices, and automated PDF extraction pipelines serving 4,000+ active users.",
    },
    {
      role: "Open-Source Maintainer",
      company: "Campus Developer Community",
      period: "2024 - Present",
      description:
        "Led a 12-member builder club shipping open-source developer tools and hosting weekend hackathons.",
    },
  ],
  projects: [
    {
      name: "FounderMap",
      description:
        "Open-source cold-outreach engine ranking Indian startup founders with zero API keys and live DNS/MX email verification.",
      techStack: ["TypeScript", "Next.js", "Tailwind CSS", "Node.js", "Python"],
    },
    {
      name: "PulseEval",
      description:
        "Lightweight evaluation harness comparing local Ollama models on latency and hallucination rate.",
      techStack: ["Python", "FastAPI", "PostgreSQL", "Docker"],
    },
  ],
  skills: [
    "TypeScript",
    "Next.js",
    "React",
    "Node.js",
    "Python",
    "FastAPI",
    "PostgreSQL",
    "Tailwind CSS",
    "Docker",
    "Open Source",
  ],
  interests: [
    "Consumer AI",
    "Agentic Coding",
    "Developer Tools",
    "Open Source",
    "Product Design",
  ],
  outsideActivities: [
    "Weekend hackathon builder & open-source contributor",
    "Writes technical breakdowns on product UX and system design",
    "Badminton and endurance running",
  ],
  targetRoles: ["Founding Full-Stack Intern", "Full-Stack", "Product Engineering", "AI/ML"],
  targetSectors: ["AI & LLMs", "Developer Tools", "Consumer Tech", "Fintech"],
  bioSummary:
    "Full-stack CS undergrad who loves shipping zero-to-one AI and developer products fast, cares deeply about clean UX and frugal systems, and wants to work directly with founders at high-velocity Indian startups.",
};
