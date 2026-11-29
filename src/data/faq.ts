// Shared by the homepage and the contact page.
// shortcut: draft answers, to be checked with Nigel before launch.

export interface FaqItem {
  question: string;
  answer: string;
}

export const faqItems: readonly FaqItem[] = [
  {
    question: "How much is a callout?",
    answer:
      "A callout for standard domestic plumbing and heating jobs is £100. Larger jobs are quoted first.",
  },
  {
    question: "Which areas do you cover?",
    answer: "I’m based in Enfield and cover all of London.",
  },
  {
    question: "Are you Gas Safe registered?",
    answer:
      "Yes. I’m a Gas Safe registered engineer, so I can work on gas boilers and appliances.",
  },
  {
    question: "Do you take on renovations and commercial work?",
    answer:
      "Yes. I work on renovations, offices and corporate projects, each quoted per job. Send me the details and I’ll get back to you.",
  },
];
