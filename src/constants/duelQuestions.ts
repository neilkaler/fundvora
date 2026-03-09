export interface DuelQuestion {
  q: string;
  a: string[];
  correct: number;
}

export const DUEL_QUESTIONS: DuelQuestion[] = [
  {
    q: "You earn $200 per month and spend $180. What is your most likely financial outcome if this continues?",
    a: ["Your savings will grow quickly", "You will slowly build savings", "You will eventually run out of money", "You will be debt-free forever"],
    correct: 1
  },
  {
    q: "You receive $500 as a gift. What is the most financially responsible first step?",
    a: ["Spend it immediately", "Hide it and forget it", "Allocate it between saving and spending", "Lend it all to a friend"],
    correct: 2
  },
  {
    q: "If your fixed expenses increase but your income stays the same, what should you adjust first?",
    a: ["Ignore the increase", "Reduce discretionary spending", "Increase luxury purchases", "Stop tracking money"],
    correct: 1
  },
  {
    q: "Why is having only one income source risky?",
    a: ["It increases savings", "It creates financial dependence on one stream", "It lowers taxes", "It guarantees stability"],
    correct: 1
  },
  {
    q: "If you consistently overspend in one category, what does that indicate?",
    a: ["Your income is too high", "Your budget may not reflect reality", "Tracking is useless", "Saving is unnecessary"],
    correct: 1
  },
  {
    q: "You plan to buy a $1,000 laptop in 5 months. What is the minimum you should save monthly?",
    a: ["$50", "$100", "$200", "$500"],
    correct: 2
  },
  {
    q: "If you save 10% of your income consistently, what habit are you building?",
    a: ["Impulse spending", "Financial discipline", "Debt reliance", "Risk-taking"],
    correct: 1
  },
  {
    q: "Which situation weakens long-term financial stability the most?",
    a: ["Saving before spending", "Spending before saving", "Tracking expenses weekly", "Setting financial goals"],
    correct: 1
  },
  {
    q: "If your expenses are unpredictable each month, what is the smartest solution?",
    a: ["Stop budgeting", "Create a buffer category", "Spend more freely", "Ignore the variation"],
    correct: 1
  },
  {
    q: "If you increase income but increase spending equally, what happens?",
    a: ["Net savings improve", "Financial position stays the same", "Wealth grows rapidly", "Expenses disappear"],
    correct: 1
  },
  {
    q: "A friend buys expensive items to “look successful” but has no savings. What is the main risk?",
    a: ["Higher confidence", "Reduced long-term security", "Better budgeting", "Stronger credit"],
    correct: 1
  },
  {
    q: "Why is tracking small daily expenses important?",
    a: ["They never add up", "They often impact total spending significantly", "They reduce income", "They are required by law"],
    correct: 1
  },
  {
    q: "If you save money but keep it in cash at home, what is a downside?",
    a: ["It earns growth", "It risks loss or no interest gain", "It increases value", "It builds credit"],
    correct: 1
  },
  {
    q: "What does financial awareness primarily improve?",
    a: ["Luck", "Decision-making", "Popularity", "Grades"],
    correct: 1
  },
  {
    q: "If your savings rate is 0% for 12 months, what does this suggest?",
    a: ["Strong wealth building", "High financial resilience", "Lack of financial margin", "Excess discipline"],
    correct: 2
  },
  {
    q: "Which behavior increases financial stress over time?",
    a: ["Planning purchases", "Ignoring account balances", "Setting goals", "Reviewing spending"],
    correct: 1
  },
  {
    q: "If your emergency fund covers 3 months of expenses, what does that improve?",
    a: ["Social status", "Financial stability", "Spending ability", "Taxes"],
    correct: 1
  },
  {
    q: "What is the long-term effect of lifestyle inflation?",
    a: ["Savings grow", "Expenses rise with income", "Debt decreases", "Budget improves"],
    correct: 1
  },
  {
    q: "Why is consistency more powerful than occasional large savings?",
    a: ["It builds reliable habits", "It reduces math", "It increases spending", "It avoids banks"],
    correct: 0
  },
  {
    q: "If two people earn the same amount, but one tracks spending and one doesn’t, who is more likely to build savings?",
    a: ["The one who tracks", "The one who ignores", "Both equally", "Neither"],
    correct: 0
  },
  {
    q: "What is the main benefit of setting a deadline for a savings goal?",
    a: ["It increases pressure", "It creates focus and accountability", "It reduces income", "It eliminates spending"],
    correct: 1
  },
  {
    q: "If you rely on future income to cover today’s expenses, what risk are you taking?",
    a: ["Predictability", "Overconfidence in uncertain income", "Extra savings", "Financial growth"],
    correct: 1
  },
  {
    q: "Which action improves financial independence?",
    a: ["Increasing liabilities", "Building savings before upgrading lifestyle", "Avoiding tracking", "Spending bonuses fully"],
    correct: 1
  },
  {
    q: "What does a high savings-to-income ratio indicate?",
    a: ["Weak discipline", "Strong financial control", "Poor planning", "High debt"],
    correct: 1
  },
  {
    q: "If your financial habits today remain unchanged for 5 years, what is most likely?",
    a: ["Random outcome", "Similar financial patterns in the future", "Guaranteed wealth", "No impact"],
    correct: 1
  },
  {
    q: "You earn $300 per month and save 20%. How much do you save monthly?",
    a: ["$40", "$50", "$60", "$80"],
    correct: 2
  },
  {
    q: "You save $100 per month for 6 months. How much will you have saved?",
    a: ["$500", "$600", "$650", "$700"],
    correct: 1
  },
  {
    q: "You want to buy something that costs $900 in 9 months. How much must you save monthly?",
    a: ["$50", "$75", "$100", "$120"],
    correct: 2
  },
  {
    q: "If your monthly expenses are $400 and your income is $500, what is your savings rate?",
    a: ["10%", "15%", "20%", "25%"],
    correct: 2
  },
  {
    q: "You spend $15 per day on snacks. About how much is that per month (30 days)?",
    a: ["$300", "$350", "$400", "$450"],
    correct: 3
  },
  {
    q: "If you increase your income from $800 to $1,000 but keep expenses at $700, how much do your monthly savings increase?",
    a: ["$100", "$150", "$200", "$300"],
    correct: 2
  },
  {
    q: "You save 10% of $2,000. How much is that?",
    a: ["$100", "$150", "$200", "$250"],
    correct: 2
  },
  {
    q: "If you have $1,200 saved and spend $300, what percentage of your savings did you spend?",
    a: ["15%", "20%", "25%", "30%"],
    correct: 2
  },
  {
    q: "Your emergency fund goal is $1,500. You currently have $900. How much more do you need?",
    a: ["$50", "$600", "$700", "$800"],
    correct: 1
  },
  {
    q: "If you earn $400 and spend $320, what percentage of income are you spending?",
    a: ["60%", "70%", "80%", "90%"],
    correct: 2
  },
  {
    q: "You invest $100 and earn 5% interest. How much interest do you earn?",
    a: ["$2", "$5", "$10", "$15"],
    correct: 1
  },
  {
    q: "If you save $50 weekly, approximately how much will you save in a year (52 weeks)?",
    a: ["$2,000", "$2,400", "$2,600", "$3,000"],
    correct: 2
  },
  {
    q: "You reduce monthly spending from $600 to $500. How much will you save extra in one year?",
    a: ["$600", "$1,000", "$1,200", "$1,500"],
    correct: 2
  },
  {
    q: "If 30% of your $1,000 income goes to needs, how much is that?",
    a: ["$200", "$250", "$300", "$350"],
    correct: 2
  },
  {
    q: "You have $5,000 saved and earn 4% annually. How much do you earn in one year (simple interest)?",
    a: ["$150", "$180", "$200", "$250"],
    correct: 2
  },
  {
    q: "If you consistently save before spending, what principle are you applying?",
    a: ["Spend-first budgeting", "Pay-yourself-first strategy", "Debt acceleration", "Lifestyle inflation"],
    correct: 1
  },
  {
    q: "If your expenses rise every time your income rises, what pattern is this?",
    a: ["Smart scaling", "Lifestyle inflation", "Passive growth", "Emergency planning"],
    correct: 1
  },
  {
    q: "Why is comparing yourself financially to friends risky?",
    a: ["It improves discipline", "It can pressure overspending", "It increases savings", "It reduces stress"],
    correct: 1
  },
  {
    q: "If you delay a purchase by 48 hours and still want it, what does that reduce?",
    a: ["Income", "Impulse buying", "Savings", "Financial planning"],
    correct: 1
  },
  {
    q: "Which habit improves long-term financial stability most?",
    a: ["Random investing", "Consistent tracking", "Ignoring balances", "Spending bonuses fully"],
    correct: 1
  },
  {
    q: "If your fixed costs take up 80% of income, what risk increases?",
    a: ["High flexibility", "Low financial margin", "Higher savings", "More investment options"],
    correct: 1
  },
  {
    q: "What is the main purpose of an emergency fund?",
    a: ["Luxury spending", "Cover unexpected financial shocks", "Travel", "Gifting"],
    correct: 1
  },
  {
    q: "If you review your budget weekly instead of monthly, what improves?",
    a: ["Spending speed", "Awareness and adjustment speed", "Debt", "Random purchases"],
    correct: 1
  },
  {
    q: "Which scenario shows strong financial discipline?",
    a: ["Saving leftovers", "Saving first, spending what's left", "Spending bonuses instantly", "Ignoring small expenses"],
    correct: 1
  },
  {
    q: "If small daily expenses stop, what usually happens?",
    a: ["No impact", "Large long-term savings improvement", "Income drops", "Budget fails"],
    correct: 1
  },
  {
    q: "You have $1,000 saved. Inflation is 5% per year. If you earn 0% interest, what happens to your purchasing power?",
    a: ["It increases", "It stays the same", "It decreases", "It doubles"],
    correct: 2
  },
  {
    q: "If your savings rate increases from 10% to 25%, what improves most?",
    a: ["Short-term spending ability", "Long-term financial flexibility", "Immediate lifestyle upgrades", "Debt growth"],
    correct: 1
  },
  {
    q: "You receive irregular freelance income. What is the smartest budgeting method?",
    a: ["Spend based on your highest month", "Budget using your lowest average month", "Ignore income changes", "Spend everything immediately"],
    correct: 1
  },
  {
    q: "If a purchase requires you to use your entire savings, what should you evaluate first?",
    a: ["How impressive it looks", "Whether it reduces your financial safety", "If friends approve", "If it’s trending"],
    correct: 1
  },
  {
    q: "You save $200 monthly. After 1 year you have $2,400. What habit does this show?",
    a: ["Short-term spending focus", "Inconsistent discipline", "Compounding consistency", "Impulse control failure"],
    correct: 2
  },
  {
    q: "Which decision improves financial optionality?",
    a: ["Locking into high monthly commitments", "Keeping fixed costs low", "Increasing recurring subscriptions", "Financing luxuries"],
    correct: 1
  },
  {
    q: "If your wants exceed 50% of your income, what risk increases?",
    a: ["Higher resilience", "Reduced savings capacity", "Stronger emergency fund", "Passive income growth"],
    correct: 1
  },
  {
    q: "A 10% discount on a $300 item saves you how much?",
    a: ["$10", "$20", "$30", "$40"],
    correct: 2
  },
  {
    q: "If you buy something only because it’s discounted, what bias might affect you?",
    a: ["Strategic thinking", "Price anchoring", "Long-term planning", "Income analysis"],
    correct: 1
  },
  {
    q: "If your monthly income is $1,500 and fixed costs are $900, what percentage are fixed costs?",
    a: ["50%", "55%", "60%", "65%"],
    correct: 2
  },
  {
    q: "Which choice strengthens delayed gratification?",
    a: ["Buying immediately", "Saving toward a timed goal", "Using credit frequently", "Ignoring balances"],
    correct: 1
  },
  {
    q: "If you save 15% instead of 5% of income, how does this affect time to reach goals?",
    a: ["It increases time", "It reduces time", "No change", "Doubles expenses"],
    correct: 1
  },
  {
    q: "You earn $600 monthly. If you want a 25% savings rate, how much must you save?",
    a: ["$100", "$125", "$150", "$175"],
    correct: 2
  },
  {
    q: "If you rely on credit to cover normal expenses, what pattern is forming?",
    a: ["Wealth accumulation", "Structural overspending", "Passive income", "Strong cash flow"],
    correct: 1
  },
  {
    q: "Which scenario shows opportunity cost?",
    a: ["Saving automatically", "Choosing between two purchases", "Tracking expenses", "Setting a goal"],
    correct: 1
  },
  {
    q: "If your savings grow faster than your expenses, what improves?",
    a: ["Financial runway", "Debt ratio", "Consumption rate", "Fixed commitments"],
    correct: 0
  },
  {
    q: "You cut $5 daily spending. How much is saved in a year (365 days)?",
    a: ["$1,000", "$1,500", "$1,825", "$2,000"],
    correct: 2
  },
  {
    q: "If your emergency fund covers 6 months instead of 1 month, what increases?",
    a: ["Stress", "Risk exposure", "Financial security", "Spending speed"],
    correct: 2
  },
  {
    q: "Which habit most directly increases net worth?",
    a: ["Increasing liabilities", "Growing assets while controlling debt", "Spending bonuses", "Ignoring investments"],
    correct: 1
  },
  {
    q: "If your expenses rise 8% yearly but income rises 3%, what happens long term?",
    a: ["Surplus increases", "Deficit risk increases", "Savings accelerate", "Net income doubles"],
    correct: 1
  },
  {
    q: "Why is automation helpful in saving?",
    a: ["It removes decision fatigue", "It increases spending", "It lowers income", "It avoids budgeting"],
    correct: 0
  },
  {
    q: "If you save $2,000 earning 5% annually, about how much total after one year?",
    a: ["$2,050", "$2,100", "$2,200", "$2,250"],
    correct: 1
  },
  {
    q: "If 70% of income is fixed commitments, what decreases?",
    a: ["Financial flexibility", "Income", "Discipline", "Interest"],
    correct: 0
  },
  {
    q: "A subscription costs $12 monthly. How much yearly?",
    a: ["$120", "$132", "$140", "$144"],
    correct: 3
  },
  {
    q: "If you review spending trends quarterly, what improves?",
    a: ["Long-term adjustment ability", "Impulse buying", "Income volatility", "Random budgeting"],
    correct: 0
  },
  {
    q: "If your savings double but expenses triple, what happens to financial health?",
    a: ["Improves", "Worsens", "Stays equal", "Becomes irrelevant"],
    correct: 1
  },
  {
    q: "Which factor most impacts long-term wealth building?",
    a: ["Occasional big wins", "Consistent positive cash flow", "Lottery luck", "Spending speed"],
    correct: 1
  },
  {
    q: "If a $2,000 purchase requires 4 months of savings, what should be evaluated?",
    a: ["Social approval", "Impact on liquidity", "Brand reputation", "Popularity"],
    correct: 1
  },
  {
    q: "If income increases but savings rate decreases, what changed?",
    a: ["Financial efficiency", "Spending discipline", "Net worth growth", "Interest rate"],
    correct: 1
  },
  {
    q: "You have $3,000. If you spend 40%, how much remains?",
    a: ["$1,200", "$1,600", "$1,800", "$2,000"],
    correct: 2
  },
  {
    q: "What reduces financial volatility?",
    a: ["Stable emergency reserves", "Frequent impulse buys", "Rising liabilities", "Ignoring balances"],
    correct: 0
  },
  {
    q: "If you depend on unpredictable income, what should increase?",
    a: ["Fixed costs", "Savings buffer", "Luxury spending", "Subscriptions"],
    correct: 1
  },
  {
    q: "Which action increases financial awareness most?",
    a: ["Weekly balance reviews", "Ignoring accounts", "Spending first", "Borrowing frequently"],
    correct: 0
  },
  {
    q: "If you consistently underestimate expenses, what should you adjust?",
    a: ["Income", "Forecast accuracy", "Savings account", "Interest rate"],
    correct: 1
  },
  {
    q: "What happens if you improve savings rate by 5% annually?",
    a: ["Gradual long-term wealth acceleration", "Instant wealth", "No change", "Debt increase"],
    correct: 0
  },
  {
    q: "If your money earns less than inflation, what happens?",
    a: ["Real value decreases", "Real value increases", "Wealth doubles", "Risk disappears"],
    correct: 0
  },
  {
    q: "Which improves resilience during income loss?",
    a: ["High fixed commitments", "Diversified income streams", "Increased liabilities", "Ignoring expenses"],
    correct: 1
  },
  {
    q: "If you save $300 monthly at 6% annual growth, what helps most over time?",
    a: ["Compounding", "Impulse buying", "Spending faster", "Fixed costs"],
    correct: 0
  },
  {
    q: "What is the safest response to sudden extra income?",
    a: ["Increase lifestyle instantly", "Allocate strategically", "Ignore it", "Lend impulsively"],
    correct: 1
  },
  {
    q: "If your monthly margin (income minus expenses) is negative, what is required?",
    a: ["Higher spending", "Structural adjustment", "Ignoring data", "More subscriptions"],
    correct: 1
  },
  {
    q: "If savings cover 12 months of expenses, what increases significantly?",
    a: ["Liquidity strength", "Debt load", "Fixed costs", "Impulse rate"],
    correct: 0
  },
  {
    q: "If your savings grow at 8% annually, approximately how long to double (rule of 72)?",
    a: ["6 years", "9 years", "12 years", "15 years"],
    correct: 1
  },
  {
    q: "What strengthens long-term purchasing power?",
    a: ["Assets growing faster than inflation", "Spending growth", "Rising debt", "Ignoring trends"],
    correct: 0
  },
  {
    q: "If you reduce unnecessary costs by 15%, what improves?",
    a: ["Margin for savings", "Fixed obligations", "Risk exposure", "Consumption rate"],
    correct: 0
  },
  {
    q: "Which behavior increases wealth predictability?",
    a: ["Stable cash flow tracking", "Random purchases", "Emotional decisions", "Ignoring patterns"],
    correct: 0
  },
  {
    q: "If liabilities grow faster than assets, what happens to net worth?",
    a: ["Increases", "Decreases", "Doubles", "Stays constant"],
    correct: 1
  },
  {
    q: "What strengthens financial independence most?",
    a: ["Increasing passive income streams", "Increasing consumption", "Higher expenses", "Ignoring growth"],
    correct: 0
  },
  {
    q: "If your income volatility decreases, what improves?",
    a: ["Budget stability", "Impulse buying", "Risk", "Debt growth"],
    correct: 0
  },
  {
    q: "Which metric best reflects sustainability?",
    a: ["Savings rate", "Spending speed", "Social status", "Income size alone"],
    correct: 0
  },
  {
    q: "If your financial habits remain disciplined for 10 years, what is most likely?",
    a: ["Random outcome", "Compounded positive results", "Immediate luxury", "Zero growth"],
    correct: 1
  }
];
