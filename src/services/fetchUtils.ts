export const safeFetch = async (url: string, options?: RequestInit, retryCount = 0): Promise<Response> => {
  try {
    const response = await fetch(url, options);
    return response;
  } catch (err: any) {
    const msg = err.message || String(err);
    const isNetworkError = msg.toLowerCase().includes("failed to fetch") || 
                          msg.toLowerCase().includes("load failed") || 
                          msg.toLowerCase().includes("typeerror: fetch") || 
                          msg.toLowerCase().includes("net::err") ||
                          msg.toLowerCase().includes("networkerror") ||
                          msg.toLowerCase().includes("aborted") ||
                          msg.toLowerCase().includes("connection") ||
                          msg.toLowerCase().includes("timeout") ||
                          msg.toLowerCase().includes("unreachable") ||
                          msg.toLowerCase().includes("dns") ||
                          msg.toLowerCase().includes("proxy") ||
                          msg.toLowerCase().includes("socket") ||
                          msg.toLowerCase().includes("econnrefused") ||
                          msg.toLowerCase().includes("econnreset") ||
                          msg.toLowerCase().includes("etimedout") ||
                          msg.toLowerCase().includes("enotfound");
    
    if (isNetworkError && retryCount < 5) {
      const delay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff
      console.debug(`Network error fetching ${url}, retrying in ${delay}ms (${retryCount + 1}/5)...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return safeFetch(url, options, retryCount + 1);
    }
    
    if (isNetworkError) {
      console.error(`Final safeFetch failure [url: ${url}] [retry ${retryCount}]:`, msg);
      throw new Error(`Network error fetching ${url}. Could not connect to the server. Please check your internet connection.`);
    }
    
    console.warn(`safeFetch error [url: ${url}] [retry ${retryCount}]:`, msg);
    throw err;
  }
};
