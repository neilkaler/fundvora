import React from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  startOfWeek, 
  endOfWeek 
} from 'date-fns';
import { Transaction, UserStats } from '../types';
import { clsx } from 'clsx';
import { formatCurrency } from '../utils/format';

interface CalendarViewProps {
  transactions: Transaction[];
  userStats: UserStats | null;
  date?: Date;
  isFullScreen?: boolean;
}

export default function CalendarView({ transactions, userStats, date, isFullScreen }: CalendarViewProps) {
  const [internalMonth, setInternalMonth] = React.useState(new Date());
  
  const currentMonth = date || internalMonth;

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const getDaySpending = (day: Date) => {
    return transactions
      .filter(t => t.type === 'expense' && isSameDay(new Date(t.date), day))
      .reduce((acc, t) => acc + t.amount, 0);
  };

  const getDayIncome = (day: Date) => {
    return transactions
      .filter(t => t.type === 'income' && isSameDay(new Date(t.date), day))
      .reduce((acc, t) => acc + t.amount, 0);
  };

  const totalBalance = transactions.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

  const getHeatmapColor = (spending: number, income: number) => {
    if (income > spending) return 'bg-teal-accent shadow-[0_0_10px_rgba(20,184,166,0.5)]'; // Bright green for profit
    if (spending === 0) return 'bg-main-text/5';
    
    const balance = Math.max(1, totalBalance); // Avoid division by zero
    const percentage = (spending / balance) * 100;

    if (percentage <= 5) return 'bg-teal-accent/40';
    if (percentage <= 20) return 'bg-yellow-400/60';
    if (percentage <= 40) return 'bg-orange-accent/80';
    return 'bg-red-500';
  };

  return (
    <div className={clsx(
      "rounded-3xl transition-all",
      !isFullScreen ? "glass p-8 border border-main-text/5" : "bg-transparent p-0 pt-10"
    )}>
      {!isFullScreen && (
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-display font-bold text-main-text">Money Calendar</h3>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setInternalMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}
              className="p-2 hover:bg-main-text/10 rounded-xl transition-all text-main-text"
            >
              &larr;
            </button>
            <span className="font-display font-bold text-main-text">{format(currentMonth, 'MMMM yyyy')}</span>
            <button 
              onClick={() => setInternalMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}
              className="p-2 hover:bg-main-text/10 rounded-xl transition-all text-main-text"
            >
              &rarr;
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-bold text-muted-text/40 uppercase tracking-widest">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day, i) => {
          const spending = getDaySpending(day);
          const income = getDayIncome(day);
          const isCurrentMonth = format(day, 'M') === format(monthStart, 'M');
          const dayKey = format(day, 'yyyy-MM-dd');
          
          return (
            <div 
              key={dayKey}
              className={clsx(
                "rounded-xl p-2 flex flex-col justify-between transition-all relative group",
                isFullScreen ? "min-h-[100px] md:min-h-[120px]" : "aspect-square",
                isCurrentMonth ? getHeatmapColor(spending, income) : 'opacity-20 bg-main-text/5'
              )}
            >
              <span className="text-xs font-bold text-main-text">{format(day, 'd')}</span>
              {(spending > 0 || income > 0) && (
                <span className="text-[10px] font-bold truncate text-main-text">
                  {income > spending ? '+' : '-'}{formatCurrency(Math.abs(income - spending), userStats)}
                </span>
              )}
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-main-bg border border-main-text/10 rounded text-[10px] opacity-0 group-hover:opacity-100 pointer-events-none z-10 whitespace-nowrap text-main-text">
                {income > 0 && <div>Income: {formatCurrency(income, userStats)}</div>}
                {spending > 0 && <div>Spent: {formatCurrency(spending, userStats)}</div>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-[10px] font-bold uppercase tracking-widest text-muted-text/40">
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-teal-accent shadow-[0_0_5px_rgba(20,184,166,0.5)]" />
          <span>Profit</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-teal-accent/40" />
          <span>&lt;5% Balance</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-yellow-400/60" />
          <span>5-20% Balance</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-orange-accent/80" />
          <span>30-40% Balance</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-red-500" />
          <span>40%+ Balance</span>
        </div>
      </div>
    </div>
  );
}
