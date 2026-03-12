import { UserStats } from '../types';

export const formatCurrency = (amount: number, userStats: UserStats | null) => {
  const currency = userStats?.currency || '$';
  
  // For currencies like Yen/Won, we might want to avoid decimals
  const noDecimals = ['¥', '₩'].includes(currency);
  
  return `${currency}${amount.toLocaleString(undefined, {
    minimumFractionDigits: noDecimals ? 0 : 2,
    maximumFractionDigits: noDecimals ? 0 : 2,
  })}`;
};
