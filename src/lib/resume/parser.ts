import type { EducationEntry, ExperienceEntry, ProjectEntry, StartupSector, UserProfile } from "@/types";

const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Next.js",
  "React",
  "React Native",
  "Vue",
  "Node.js",
  "Express",
  "NestJS",
  "Python",
  "FastAPI",
  "Django",
  "Flask",
  "Go",
  "Rust",
  "Java",
  "C++",
  "Kotlin",
  "Flutter",
  "Ruby on Rails",
  "PostgreSQL",
  "MongoDB",
  "Redis",
  "ClickHouse",
  "GraphQL",
  "REST",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Tailwind CSS",
  "PyTorch",
  "TensorFlow",
  "LangChain",
  "Open Source",
  "WebRTC",
  "WebSockets",
  "Kafka",
  "Linux",
  "Playwright",
  "SQL",
  "Git",
  "Prisma",
  "Supabase",
  "Figma",
];

const INDIAN_COLLEGES = [
  "IIT Bombay",
  "IIT Delhi",
  "IIT Madras",
  "IIT Kanpur",
  "IIT Kharagpur",
  "IIT Roorkee",
  "IIT Guwahati",
  "IIT Hyderabad",
  "IIT BHU",
  "IIT Indore",
  "BITS Pilani",
  "IIIT Hyderabad",
  "IIIT Bangalore",
  "IIIT Delhi",
  "NIT Trichy",
  "NIT Surathkal",
  "NIT Warangal",
  "NIT Allahabad",
  "NIT Jaipur",
  "NIT Kurukshetra",
  "DTU",
  "Delhi Technological University",
  "NSUT",
  "IGDTUW",
  "VIT Vellore",
  "SRM",
  "Anna University",
  "Delhi University",
  "Mumbai University",
  "Pune University",
  "Savitribai Phule Pune University",
  "Jadavpur University",
  "RVCE",
  "PES University",
  "BMSCE",
  "Manipal",
  "Thapar",
  "IIEST",
];

const INDIAN_CITIES = [
  "Bengaluru",
  "Bangalore",
  "Delhi NCR",
  "New Delhi",
  "Delhi",
  "Gurgaon",
  "Gurugram",
  "Noida",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Kochi",
  "Chandigarh",
];

const CITY_CANONICAL: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  "new delhi": "Delhi NCR",
  delhi: "Delhi NCR",
  "delhi ncr": "Delhi NCR",
  gurgaon: "Delhi NCR",
  gurugram: "Delhi NCR",
  noida: "Delhi NCR",
  mumbai: "Mumbai",
  hyderabad: "Hyderabad",
  pune: "Pune",
  chennai: "Chennai",
};

const SECTOR_KEYWORDS: Array<{ sector: StartupSector; keywords: string[] }> = [
  { sector: "AI & LLMs", keywords: ["ai", "llm", "machine learning", "nlp", "agent", "pytorch", "genai", "voice ai", "rag"] },
  { sector: "Developer Tools", keywords: ["cli", "sdk", "api", "devtools", "open source", "docker", "kubernetes", "compiler", "testing"] },
  { sector: "Consumer Tech", keywords: ["consumer", "mobile", "growth", "social", "creator", "marketplace", "edtech", "b2c"] },
  { sector: "Fintech", keywords: ["fintech", "payments", "upi", "banking", "trading", "finance", "credit", "stripe", "razorpay"] },
  { sector: "B2B SaaS", keywords: ["saas", "b2b", "crm", "workflow", "automation", "enterprise", "dashboard", "analytics"] },
  { sector: "DeepTech & Space", keywords: ["space", "satellite", "robotics", "hardware", "embedded", "aerospace", "iot"] },
  { sector: "Climate & Mobility", keywords: ["ev", "climate", "battery", "energy", "mobility", "solar"] },
  { sector: "HealthTech", keywords: ["health", "medical", "diagnostics", "clinical", "biotech", "wellness"] },
];

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  const { extractText } = await import("unpdf");
  const result = await extractText(new Uint8Array(buffer), { mergePages: true });
  return (result.text ?? "").replace(/\r\n/g, "\n").trim();
}

export function extractStructuredFactsFromResume(
  rawText: string,
  fileName?: string
): Partial<UserProfile> {
  const cleanText = rawText.replace(/\r\n/g, "\n").trim();
  const lines = cleanText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const lower = cleanText.toLowerCase();

  // 1. Name: usually first non-empty line without @ or digits and 2-4 words
  const candidateName =
    lines.find((line) => {
      const words = line.split(/\s+/);
      return (
        words.length >= 2 &&
        words.length <= 4 &&
        !line.includes("@") &&
        !/\d/.test(line) &&
        !/resume|curriculum|vitae|profile|summary|experience|education/i.test(line) &&
        line.length <= 42
      );
    }) ?? "";

  // 2. Email
  const emailMatch = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch?.[0] ?? "";

  // 3. Skills
  const skills = KNOWN_SKILLS.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const boundaryPattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    return boundaryPattern.test(cleanText);
  });

  // 4. Education
  let institution = "";
  for (const college of INDIAN_COLLEGES) {
    if (lower.includes(college.toLowerCase())) {
      institution = college;
      break;
    }
  }
  if (!institution) {
    const uniLine = lines.find((line) =>
      /(university|institute of technology|college of engineering|school of engineering)/i.test(line)
    );
    if (uniLine) {
      institution = uniLine.slice(0, 70);
    }
  }

  const degreeMatch = cleanText.match(
    /(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|B\.?\s?Sc|M\.?\s?Sc|BCA|MCA|MBA|Bachelor of Technology|Bachelor of Science)/i
  );
  const fieldMatch = cleanText.match(
    /(Computer Science(?:\s*&\s*Engineering)?|Information Technology|Data Science|Electronics(?:\s*&\s*Communication)?|Electrical Engineering|Artificial Intelligence|Mathematics|Software Engineering)/i
  );
  const yearMatch = cleanText.match(/(202\d\s*[-–]\s*202\d|Class of 202\d|202[4-9])/i);

  const education: EducationEntry = {
    institution: institution || "University / College",
    degree: degreeMatch?.[0] ?? "B.Tech",
    fieldOfStudy: fieldMatch?.[0] ?? "Computer Science",
    years: yearMatch?.[0] ?? "2023 - 2027",
  };

  // 5. City
  let currentCity = "Bengaluru";
  for (const city of INDIAN_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      currentCity = CITY_CANONICAL[city.toLowerCase()] ?? city;
      break;
    }
  }

  // 6. Experience extraction (lines matching role keywords)
  const pastExperience: ExperienceEntry[] = [];
  const roleRegex =
    /(intern|engineer|developer|founder|maintainer|lead|researcher|analyst|fellow)/i;
  for (let i = 0; i < lines.length && pastExperience.length < 3; i++) {
    const line = lines[i] ?? "";
    if (
      roleRegex.test(line) &&
      line.length >= 10 &&
      line.length <= 100 &&
      !line.includes("@") &&
      !/^[-•*]/.test(line)
    ) {
      const parts = line.split(/[|–—-]| at /i).map((p) => p.trim()).filter(Boolean);
      const role = parts[0] ?? line;
      const company = parts[1] ?? "Tech Organization";
      const nextLine = lines[i + 1] ?? "";
      const periodMatch = (line + " " + nextLine).match(
        /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+20\d\d\s*[-–]\s*(?:Present|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+20\d\d)|20\d\d\s*[-–]\s*(?:Present|20\d\d))/i
      );
      pastExperience.push({
        role: role.slice(0, 60),
        company: company.slice(0, 50),
        period: periodMatch?.[0] ?? "Recent",
        description: nextLine.length > 20 ? nextLine.slice(0, 180) : undefined,
      });
    }
  }

  // 7. Projects extraction (look after "Projects" heading)
  const projects: ProjectEntry[] = [];
  const projectsIdx = lines.findIndex((line) => /^projects?\b/i.test(line));
  if (projectsIdx !== -1) {
    for (let i = projectsIdx + 1; i < Math.min(lines.length, projectsIdx + 14) && projects.length < 3; i++) {
      const line = lines[i] ?? "";
      if (/^(education|skills|experience|achievements|certifications|awards)\b/i.test(line)) {
        break;
      }
      if (line.length >= 8 && line.length <= 95 && !/^[-•*]/.test(line)) {
        const nextLine = lines[i + 1] ?? "";
        const projSkills = KNOWN_SKILLS.filter((s) =>
          (line + " " + nextLine).toLowerCase().includes(s.toLowerCase())
        ).slice(0, 4);
        projects.push({
          name: line.split(/[|–—:-]/)[0]?.trim().slice(0, 50) || line.slice(0, 40),
          description:
            nextLine.length > 15
              ? nextLine.replace(/^[-•*]\s*/, "").slice(0, 180)
              : `Built ${line.slice(0, 60)}`,
          techStack: projSkills.length > 0 ? projSkills : skills.slice(0, 3),
        });
      }
    }
  }

  // 8. Target sectors inferred from resume content
  const inferredSectors: StartupSector[] = [];
  for (const entry of SECTOR_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      inferredSectors.push(entry.sector);
    }
  }

  const targetRoles: string[] = [];
  if (/full[- ]?stack/i.test(cleanText) || (skills.includes("React") && skills.includes("Node.js"))) {
    targetRoles.push("Full-Stack");
  }
  if (/ai|ml|machine learning|llm|pytorch/i.test(cleanText)) {
    targetRoles.push("AI/ML");
  }
  if (/frontend|next\.js|react|ui|design/i.test(cleanText)) {
    targetRoles.push("Product Engineering");
  }
  if (/backend|go|rust|distributed|fastapi|postgres/i.test(cleanText)) {
    targetRoles.push("Backend Systems");
  }
  if (targetRoles.length === 0) {
    targetRoles.push("Full-Stack", "Product Engineering");
  }

  return {
    fullName: candidateName || "Candidate",
    email,
    resumeFileName: fileName,
    resumeRawText: cleanText.slice(0, 12000),
    education,
    currentCity,
    hometown: currentCity,
    pastExperience,
    projects,
    skills: skills.length > 0 ? skills : ["TypeScript", "React", "Python"],
    targetSectors:
      inferredSectors.length > 0
        ? inferredSectors.slice(0, 4)
        : ["AI & LLMs", "Developer Tools", "Consumer Tech"],
    targetRoles,
    bioSummary: `${education.degree}${education.fieldOfStudy ? ` in ${education.fieldOfStudy}` : ""} at ${education.institution} focused on ${(skills.slice(0, 4).join(", ") || "full-stack engineering")}.`,
  };
}
