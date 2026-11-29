// shortcut: draft copy, to be checked with Nigel before launch.

// shortcut: draft list, until the final services are agreed with Nigel.
export const services = [
  {
    title: "Emergency plumbing",
    body: "Leaks, burst pipes and blocked drains across London. £100 callout.",
  },
  {
    title: "Boilers and central heating",
    body: "Gas Safe registered boiler repairs, servicing and installation.",
  },
  {
    title: "Renovations and commercial work",
    body: "Plumbing and heating for renovations, offices and corporate projects.",
  },
] as const;

export const steps = [
  {
    number: "01",
    title: "Send a request",
    body: "Tell me what the problem is and where you are.",
  },
  {
    number: "02",
    title: "Book a consultation",
    body: "I come and look at the job.",
  },
  {
    number: "03",
    title: "Quote and service date",
    body: "Accept the quote and we book a date for the work.",
  },
] as const;
