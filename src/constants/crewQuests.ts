import { CrewQuest } from '../types';

export const CREW_QUESTS: CrewQuest[] = [
  {
    id: 'save_15_percent',
    name: "Wealth Builders",
    description: "Crew members collectively save 15% of total income this week.",
    target_percentage: 15,
    type: 'savings',
    reward_xp: 2000
  },
  {
    id: 'quiz_mastery',
    name: "Brain Power",
    description: "The crew completes total quizzes equal to 300% of the member count.",
    target_percentage: 300,
    type: 'xp',
    reward_xp: 1500
  },
  {
    id: 'duel_champions',
    name: "Street Fighters",
    description: "Collective wins in duels reach 100% of the crew's member count.",
    target_percentage: 100,
    type: 'duels',
    reward_xp: 2500
  },
  {
    id: 'streak_loyalty',
    name: "Steady Hands",
    description: "80% of crew members maintain their daily login streaks active.",
    target_percentage: 80,
    type: 'consistency',
    reward_xp: 1500
  },
  {
    id: 'investor_mindset',
    name: "Capital Growth",
    description: "Average savings progress hits 20% of individual goal targets.",
    target_percentage: 20,
    type: 'savings',
    reward_xp: 2000
  },
  {
    id: 'social_butterfly',
    name: "Social Network",
    description: "Combined new friends added exceeds 50% of crew member count.",
    target_percentage: 50,
    type: 'consistency',
    reward_xp: 1000
  },
  {
    id: 'budget_discipline',
    name: "Budget Kings",
    description: "Total crew expenses capped at 75% of total income.",
    target_percentage: 75,
    type: 'savings',
    reward_xp: 2500
  }
];
