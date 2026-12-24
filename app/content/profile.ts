export const appointmentUrl = "https://calendar.app.google/joYU8cwjJnHLgXa66";

/** Phones have no room for every link in the menu. The footer always lists them all. */
export const sectionLinks: { label: string; href: string; hideInPhoneMenu?: boolean }[] = [
  { label: "Experience", href: "/#experience", hideInPhoneMenu: true },
  { label: "Projects", href: "/projects" },
  { label: "Services", href: "/#services" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/#faq", hideInPhoneMenu: true },
  { label: "Contact", href: "/#contact" },
];

export const socialLinks = [
  { label: "Email", href: "mailto:m.awaisarif17@gmail.com" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/muhammadawaisarif/" },
  { label: "GitHub", href: "https://github.com/awaisarif18" },
  { label: "YouTube", href: "https://www.youtube.com/muhammadawaisarif" },
  { label: "Instagram", href: "https://www.instagram.com/awais.deploys" },
];

/** What the camera in the experience section sees. The drawings are in components/home/camera/town.tsx. */
export type Scene = "sorting" | "office" | "clinic" | "photographer";

export const experience: { date: string; company: string; role: string; contribution: string; scene: Scene; stamp: string }[] = [
  {
    date: "Jan 2026 to present",
    company: "CodeBricks Global",
    role: "AI/ML Engineer",
    contribution: "I turn consumer research methods into software analysts can run, including survey classification, validation, and statistical modelling.",
    scene: "sorting",
    stamp: "JAN 2026",
  },
  {
    date: "Aug 2023 to Jan 2024",
    company: "Gigalabs",
    role: "Software Engineering Intern",
    contribution: "I was the sole developer of an internal platform used by more than 50 employees. I also contributed to the Plexxis enterprise project.",
    scene: "office",
    stamp: "AUG 2023",
  },
  {
    date: "June 2022",
    company: "Independent Client Work",
    role: "Freelance Software Engineer",
    contribution: "For a medical consultancy, I built the site, set up the domain, and gave patients a way to book appointments online.",
    scene: "clinic",
    stamp: "JUN 2022",
  },
];

export const bio = [
  "I studied computer science at COMSATS. Outside engineering, I take my camera into the mountains.",
  "I’m based in Lahore, Pakistan. I take on remote freelance projects and I’m open to full-time roles.",
];

export const approach = {
  intro: "I work with the people who do the job today. They help me spot the exceptions and check the first version against their own work.",
  steps: [
    { title: "Start With a Real Example", text: "Walk through a survey response, a document question, or a record your team reviews." },
    { title: "Agree on a Good Result", text: "Pick examples to test and decide which cases still need someone’s judgment." },
    { title: "Prototype, Pilot, Release", text: "Build one useful part and test it on your examples. Pilot it with the people who do the work, then release it into the full workflow." },
  ],
};
