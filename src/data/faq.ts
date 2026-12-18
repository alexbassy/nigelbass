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
      "For standard domestic plumbing and heating jobs, the callout charge is £120, plus the cost of the job. You only pay it when I’m called out to fix something. It’s free for me to come and diagnose the problem or give you an estimate over the phone. Larger jobs are quoted first.",
  },
  {
    question: "Do you offer free estimates?",
    answer:
      "Yes. I can come and diagnose the problem, or give you an estimate over the phone, for free. Fill in the contact form and I’ll call you.",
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
