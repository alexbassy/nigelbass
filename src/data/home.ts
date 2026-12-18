// shortcut: draft copy, to be checked with Nigel before launch.

// shortcut: draft list, until the final services are agreed with Nigel.
export const services = [
  {
    title: "Emergency plumbing",
    body: "Leaks, burst pipes and blocked drains across London.",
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

// The worries people have when something goes wrong, in their words, each answered by the
// matching line in `responses`.
export const burdens = [
  "My boiler’s packed up and it’s freezing.",
  "There’s a leak and I can’t find it.",
  "I’ve been stung by a cowboy before.",
  "I’m dreading a nasty surprise bill.",
  "Tradesmen never turn up when they say.",
] as const;

export const responses = [
  "Heating and hot water back on, sharpish.",
  "I’ll find the leak and fix it properly.",
  "Gas Safe, with 30+ years in the trade.",
  "Free estimates, and a clear price before I start.",
  "I turn up on time and keep you posted.",
] as const;

export const steps = [
  {
    number: "01",
    title: "Send a request",
    body: "Fill in the form and I’ll call you.",
  },
  {
    number: "02",
    title: "Book a consultation",
    body: "I come and look at the job and give you a free estimate.",
  },
  {
    number: "03",
    title: "Quote and service date",
    body: "Accept the quote and we book a date for the work.",
  },
] as const;
