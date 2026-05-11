import { UserStats } from '../types';

export const formatCurrency = (amount: number, userStats: UserStats | null, includeSymbol: boolean = true) => {
  const currency = userStats?.currency || '$';
  
  // Robustness check for non-numeric amounts
  if (amount === undefined || amount === null || isNaN(amount)) {
    return includeSymbol ? `${currency}0.00` : '0.00';
  }
  
  // Currencies with 0 decimal places
  const noDecimalCurrencies = ['¥', '₩', '₫'];
  // Currencies with 3 decimal places
  const threeDecimalCurrencies = ['KD', 'BD', 'OMR'];
  
  let decimals = 2;
  if (noDecimalCurrencies.includes(currency)) {
    decimals = 0;
  } else if (threeDecimalCurrencies.includes(currency)) {
    decimals = 3;
  }

  const formattedAmount = amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (!includeSymbol) return formattedAmount;

  if (currency.length > 1) {
    return `${formattedAmount} ${currency}`;
  }
  
  return `${currency}${formattedAmount}`;
};
