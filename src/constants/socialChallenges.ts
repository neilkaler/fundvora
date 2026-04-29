export interface SocialChallenge {
  id: number;
  title: string;
  description: string;
  winCondition: string;
  xpReward: number;
  category?: string;
}

export const SOCIAL_CHALLENGES: SocialChallenge[] = [
  {
    id: 1,
    title: "The 20% Lock-In",
    description: "Save at least 20% of your total income this week before spending anything else.",
    winCondition: "(income - total expenses) ÷ income ≥ 20%",
    xpReward: 1000
  },
  {
    id: 2,
    title: "Stack the Gap",
    description: "Keep your total expenses under 80% of whatever you earned this week.",
    winCondition: "total expenses ÷ income < 80%",
    xpReward: 1000
  },
  {
    id: 3,
    title: "Double Down Week",
    description: "Save double your usual saving rate this week compared to your 4-week average.",
    winCondition: "this week's save rate ≥ 2x your 4-week average save rate",
    xpReward: 1000
  },
  {
    id: 4,
    title: "Food Check",
    description: "Food is essential but it can creep up. Keep your food spending under 25% of your total expenses this week.",
    winCondition: "food spend ÷ total expenses ≤ 25%",
    xpReward: 1000,
    category: "FOOD"
  },
  {
    id: 5,
    title: "Cook or Cut",
    description: "Did food eat more than 30% of your expenses last week? This week bring it down by at least 20% relative to last week.",
    winCondition: "food spend this week ÷ food spend last week ≤ 80%",
    xpReward: 1000,
    category: "FOOD"
  },
  {
    id: 6,
    title: "Fun on a Budget",
    description: "Keep entertainment under 15% of your total expenses this week. Still have fun, just be deliberate about it.",
    winCondition: "entertainment ÷ total expenses ≤ 15%",
    xpReward: 1000,
    category: "ENTERTAINMENT"
  },
  {
    id: 7,
    title: "Entertainment Freeze",
    description: "Cut your entertainment spending by at least 50% compared to your own previous week.",
    winCondition: "entertainment this week ÷ entertainment last week ≤ 50%",
    xpReward: 1000,
    category: "ENTERTAINMENT"
  },
  {
    id: 8,
    title: "Move Smarter",
    description: "Keep transport under 20% of your total expenses this week. Walk, carpool, plan trips — whatever it takes.",
    winCondition: "transport ÷ total expenses ≤ 20%",
    xpReward: 1000,
    category: "TRANSPORT"
  },
  {
    id: 9,
    title: "The Shopping Pause",
    description: "Before any shopping purchase, log it first and wait. Keep shopping under 20% of your total expenses this week.",
    winCondition: "shopping ÷ total expenses ≤ 20%",
    xpReward: 1000,
    category: "SHOPPING"
  },
  {
    id: 10,
    title: "The Shrink Challenge",
    description: "Whatever you spent on shopping last week, cut it by at least 25% this week.",
    winCondition: "shopping this week ÷ shopping last week ≤ 75%",
    xpReward: 1000,
    category: "SHOPPING"
  },
  {
    id: 11,
    title: "The 24hr Rule",
    description: "Any shopping purchase above 10% of your weekly income must be logged 24 hours before you buy it.",
    winCondition: "every qualifying shopping purchase has a pre-log entry",
    xpReward: 1000,
    category: "SHOPPING"
  },
  {
    id: 12,
    title: "Invest in Yourself",
    description: "Make sure education is at least 5% of your total expenses this week. Books, courses, tools — it counts.",
    winCondition: "education ÷ total expenses ≥ 5%",
    xpReward: 1000,
    category: "EDUCATION"
  },
  {
    id: 13,
    title: "Education First",
    description: "Spend more on education than on entertainment this week. Simple as that.",
    winCondition: "education spend > entertainment spend",
    xpReward: 1000,
    category: "EDUCATION"
  },
  {
    id: 14,
    title: "Multi-Stream Week",
    description: "Log income from at least 2 different income categories this week (e.g. allowance + side hustle, job + gift).",
    winCondition: "≥ 2 distinct income categories logged",
    xpReward: 1000,
    category: "INCOME CHALLENGES"
  },
  {
    id: 15,
    title: "Side Hustle Boost",
    description: "Earn something from your side hustle this week. Any amount. Just activate it.",
    winCondition: "side hustle income > 0 logged this week",
    xpReward: 1000,
    category: "INCOME CHALLENGES"
  },
  {
    id: 16,
    title: "Side Hustle Ratio",
    description: "Make your side hustle at least 20% of your total income this week.",
    winCondition: "side hustle income ÷ total income ≥ 20%",
    xpReward: 1000,
    category: "INCOME CHALLENGES"
  },
  {
    id: 17,
    title: "Gift to Goal",
    description: "Received a gift this week? Put at least 50% of it directly toward a savings goal instead of spending it.",
    winCondition: "gift income logged + ≥ 50% allocated to a goal",
    xpReward: 1000,
    category: "INCOME CHALLENGES"
  },
  {
    id: 18,
    title: "Log Streak",
    description: "Log at least one transaction every single day for 7 days. No gaps.",
    winCondition: "7/7 days with at least 1 logged entry",
    xpReward: 1000,
    category: "HABITS & LOGGING"
  },
  {
    id: 19,
    title: "Budget vs Reality",
    description: "Set a spending limit for any 3 expense categories at the start of the week. Stay within 10% of all 3.",
    winCondition: "all 3 chosen categories within ±10% of set limit",
    xpReward: 1000,
    category: "HABITS & LOGGING"
  },
  {
    id: 20,
    title: "Zero Overspend Week",
    description: "Stay under your self-set budget in every single expense category you have active this week.",
    winCondition: "0 categories over budget",
    xpReward: 1000,
    category: "HABITS & LOGGING"
  },
  {
    id: 21,
    title: "The Full Balance",
    description: "Spread your expenses so no single category takes up more than 40% of your total expenses this week.",
    winCondition: "every expense category ÷ total expenses ≤ 40%",
    xpReward: 1000,
    category: "BOSS CHALLENGES"
  },
  {
    id: 22,
    title: "Beat Your Best",
    description: "Beat your personal best saving rate from any week in your history. Self-competition only.",
    winCondition: "this week's save % > your all-time personal best",
    xpReward: 1000,
    category: "BOSS CHALLENGES"
  },
  {
    id: 23,
    title: "Income Up, Expenses Down",
    description: "Earn more than last week AND spend less than last week — both conditions must be true.",
    winCondition: "income > last week's income AND expenses < last week's expenses",
    xpReward: 1000,
    category: "BOSS CHALLENGES"
  }
];
