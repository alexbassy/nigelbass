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

export const burdens = [
  "Water where it shouldn’t be.",
  "The boiler won’t fire up.",
  "Radiators cold at the top.",
  "Builders who never call back.",
  "No idea what it’ll cost.",
] as const;

export const responses = [
  "Leaks traced and fixed properly.",
  "Gas Safe registered boiler repairs.",
  "Heating balanced and running right.",
  "One engineer who turns up.",
  "£100 callout, quotes up front.",
] as const;

// The 32 boroughs and the City, so "all of London" reads as it is.
export const areas = [
  "Enfield",
  "Barnet",
  "Haringey",
  "Waltham Forest",
  "Islington",
  "Hackney",
  "Camden",
  "City of London",
  "Westminster",
  "Tower Hamlets",
  "Newham",
  "Redbridge",
  "Havering",
  "Barking and Dagenham",
  "Greenwich",
  "Lewisham",
  "Southwark",
  "Lambeth",
  "Wandsworth",
  "Kensington and Chelsea",
  "Hammersmith and Fulham",
  "Brent",
  "Harrow",
  "Hillingdon",
  "Ealing",
  "Hounslow",
  "Richmond upon Thames",
  "Kingston upon Thames",
  "Merton",
  "Sutton",
  "Croydon",
  "Bromley",
  "Bexley",
] as const;

export const steps = [
  {
    number: "01",
    title: "Get in touch",
    body: "Send a message with what’s going on and where you are in London. Photos help.",
  },
  {
    number: "02",
    title: "Callout or quote",
    body: "Domestic jobs start with a £100 callout. Renovations and commercial work get a quote first.",
  },
  {
    number: "03",
    title: "The work gets done",
    body: "Done properly the first time, with over 30 years’ experience behind it.",
  },
  {
    number: "04",
    title: "Tidy and finished",
    body: "Everything tested, the space left clean, and you get on with your day.",
  },
] as const;
