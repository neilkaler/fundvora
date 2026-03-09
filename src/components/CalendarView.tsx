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
import { Transaction } from '../types';
import { clsx } from 'clsx';

interface CalendarViewProps {
  transactions: Transaction[];
}

export default function CalendarView({ transactions }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());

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

  const getHeatmapColor = (amount: number) => {
    if (amount === 0) return 'bg-main-text/5';
    if (amount <= 10) return 'bg-teal-accent/40';
    if (amount <= 25) return 'bg-teal-accent/80';
    if (amount <= 75) return 'bg-orange-accent/60';
    if (amount <= 100) return 'bg-orange-accent';
    return 'bg-red-500';
  };

  return (
    <div className="glass rounded-3xl p-8 border border-main-text/5">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-display font-bold text-main-text">Money Calendar</h3>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}
            className="p-2 hover:bg-main-text/10 rounded-xl transition-all text-main-text"
          >
            &larr;
          </button>
          <span className="font-display font-bold text-main-text">{format(currentMonth, 'MMMM yyyy')}</span>
          <button 
            onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}
            className="p-2 hover:bg-main-text/10 rounded-xl transition-all text-main-text"
          >
            &rarr;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-bold text-muted-text/40 uppercase tracking-widest">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day, i) => {
          const amount = getDaySpending(day);
          const isCurrentMonth = format(day, 'M') === format(monthStart, 'M');
          
          return (
            <div 
              key={i}
              className={clsx(
                "aspect-square rounded-xl p-2 flex flex-col justify-between transition-all relative group",
                isCurrentMonth ? getHeatmapColor(amount) : 'opacity-20 bg-main-text/5'
              )}
            >
              <span className="text-xs font-bold text-main-text">{format(day, 'd')}</span>
              {amount > 0 && (
                <span className="text-[10px] font-bold truncate text-main-text">${Math.round(amount)}</span>
              )}
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-main-bg border border-main-text/10 rounded text-[10px] opacity-0 group-hover:opacity-100 pointer-events-none z-10 whitespace-nowrap text-main-text">
                Spent: ${amount.toLocaleString()}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-center space-x-4 text-[10px] font-bold uppercase tracking-widest text-muted-text/40">
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-main-text/5" />
          <span>$0</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-teal-accent/40" />
          <span>&lt;$10</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-teal-accent/80" />
          <span>$25</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-orange-accent/60" />
          <span>$75</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 rounded bg-red-500" />
          <span>$100+</span>
        </div>
      </div>
    </div>
  );
}
