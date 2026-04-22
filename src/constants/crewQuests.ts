import { CrewQuest } from '../types';

export const CREW_QUESTS: CrewQuest[] = [
  {
    id: 'save_15_percent',
    name: "Wealth Builders",
    description: "Every crew member saves at least 15% of their weekly income on average.",
    target_percentage: 15,
    type: 'savings',
    reward_xp: 500
  },
  {
    id: 'quiz_mastery',
    name: "Brain Power",
    description: "Combined, the crew completes a total number of quizzes equal to 300% of the crew's member count.",
    target_percentage: 300,
    type: 'xp',
    reward_xp: 400
  },
  {
    id: 'duel_champions',
    name: "Street Fighters",
    description: "Crew members collectively win enough duels to equal 100% of the crew's member count.",
    target_percentage: 100,
    type: 'duels',
    reward_xp: 600
  },
  {
    id: 'streak_loyalty',
    name: "Steady Hands",
    description: "80% of crew members maintain their daily login streak all week.",
    target_percentage: 80,
    type: 'consistency',
    reward_xp: 450
  },
  {
    id: 'investor_mindset',
    name: "Capital Growth",
    description: "Average weekly savings per member exceeds 20% of their individual goals.",
    target_percentage: 20,
    type: 'savings',
    reward_xp: 550
  },
  {
    id: 'social_butterfly',
    name: "Social Network",
    description: "Every member adds at least 1 new friend this week.",
    target_percentage: 100,
    type: 'consistency',
    reward_xp: 300
  },
  {
    id: 'budget_discipline',
    name: "Budget Kings",
    description: "Total crew expenses are less than 75% of total crew income this week.",
    target_percentage: 75,
    type: 'savings',
    reward_xp: 700
  }
];
