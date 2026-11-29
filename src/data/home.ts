// shortcut: draft copy, to be checked with Nigel before launch.

export const heroFacts = [
  {
    label: "Domestic callout",
    text: "£100 for standard plumbing and heating jobs at home.",
    modifier: "-back",
  },
  {
    label: "Larger work",
    text: "Renovations, offices and commercial projects, quoted per job.",
    modifier: "-front",
  },
] as const;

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
    title: "Tell me about the job",
    body: "Send a request describing the problem and where you are in London.",
  },
  {
    number: "02",
    title: "Book a consultation",
    body: "Pick a time for me to come and take a look.",
  },
  {
    number: "03",
    title: "Accept the quote and book in",
    body: "Happy with the quote? Choose a service date and I’ll get it done.",
  },
] as const;
