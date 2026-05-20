import { toast } from 'sonner';

/**
 * Strips technical noise from error messages to make them more user-friendly.
 */
export function getFriendlyErrorMessage(error: any): string {
  if (!error) return 'An unexpected error occurred.';
  
  const msg = error.message || String(error);
  const lowerMsg = msg.toLowerCase();

  // Network Errors
  if (
    lowerMsg.includes('failed to fetch') || 
    lowerMsg.includes('load failed') || 
    lowerMsg.includes('network error') ||
    lowerMsg.includes('abort') ||
    lowerMsg.includes('fetch') ||
    lowerMsg.includes('typeerror: fetch') ||
    lowerMsg.includes('unreachable') ||
    lowerMsg.includes('connection unstable') ||
    lowerMsg.includes('econnrefused') ||
    lowerMsg.includes('econnreset') ||
    lowerMsg.includes('etimedout') ||
    lowerMsg.includes('blocked by client') ||
    lowerMsg.includes('securityerror')
  ) {
    if (lowerMsg.includes('blocked by client')) {
      return 'Request Blocked: An ad-blocker or firewall blocked a request to the database. Please try disabling ad-blockers for this site.';
    }
    return 'Connection Lost: We could not connect to the database. Please check your internet connection or refresh the page.';
  }

  // Auth Errors
  if (lowerMsg.includes('not authenticated') || 
      lowerMsg.includes('unauthorized') || 
      lowerMsg.includes('jwt expired') ||
      lowerMsg.includes('token is expired') ||
      lowerMsg.includes('session expired') ||
      lowerMsg.includes('invalid jwt')) {
    return 'Session expired. Please refresh the page to sign in again.';
  }

  // Database / Supabase specific technicalities
  if (lowerMsg.includes('rls policy') || lowerMsg.includes('permission denied')) {
    return 'Access Denied: You do not have permission to perform this action.';
  }

  if (lowerMsg.includes('duplicate key') || lowerMsg.includes('already exists')) {
    return 'Conflict: This record already exists.';
  }

  return msg;
}

/**
 * Toasts a friendly error message and logs the original error.
 */
export function toastFriendlyError(error: any, fallback?: string) {
  const friendlyMsg = getFriendlyErrorMessage(error);
  console.error('[Error Handler] Original Error:', error);
  
  // If it's a generic message and we have a specific fallback context, use it
  if (friendlyMsg === error.message && fallback) {
    toast.error(`${fallback}: ${friendlyMsg}`);
  } else {
    toast.error(friendlyMsg);
  }
}
