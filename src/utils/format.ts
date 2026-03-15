import { UserStats } from '../types';

export const formatCurrency = (amount: number, userStats: UserStats | null) => {
  const currency = userStats?.currency || '$';
  
  // For currencies like Yen/Won, we might want to avoid decimals
  const noDecimals = ['¥', '₩'].includes(currency);
  
  const formattedAmount = amount.toLocaleString(undefined, {
    minimumFractionDigits: noDecimals ? 0 : 2,
    maximumFractionDigits: noDecimals ? 0 : 2,
  });

  if (currency.length > 1) {
    return `${formattedAmount} ${currency}`;
  }
  
  return `${currency}${formattedAmount}`;
};
