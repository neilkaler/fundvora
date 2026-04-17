import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { db, auth } from './firebase';

const ensureAuth = async () => {
  try {
    if (auth.currentUser) return auth.currentUser;
    
    // Attempt anonymous sign in, but handle restriction gracefully
    const user = await signInAnonymously(auth).then(res => res.user).catch(err => {
      // Common error in restricted environments like the preview iframe
      if (err.code === 'auth/admin-restricted-operation' || err.code === 'auth/operation-not-allowed') {
        return null;
      }
      throw err;
    });
    
    return user;
  } catch (error) {
    // Only warn once to avoid console flooding
    return null;
  }
};

export const firebaseSocialService = {
  getWeeklyChallengeCompletions: async () => {
    const user = await ensureAuth();
    if (!user) return [];

    const q = query(
      collection(db, 'social_challenge_completions'),
      where('user_id', '==', user.uid)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  claimWeeklyChallengeXP: async (challengeId: number, week: number, year: number, xp: number) => {
    const user = await ensureAuth();
    if (!user) throw new Error('User not authenticated');

    // Check if already claimed to prevent duplicates
    const q = query(
      collection(db, 'social_challenge_completions'),
      where('user_id', '==', user.uid),
      where('challenge_id', '==', challengeId),
      where('week_number', '==', week),
      where('year', '==', year)
    );
    
    const existing = await getDocs(q);
    if (!existing.empty) {
      console.warn('Challenge already claimed for this week');
      return;
    }

    // 1. Record completion
    await addDoc(collection(db, 'social_challenge_completions'), {
      user_id: user.uid,
      challenge_id: challengeId,
      week_number: week,
      year: year,
      completed_at: serverTimestamp(),
      xp_claimed: true
    });

    // 2. Award XP in Firestore (for social leaderboard/profile)
    const userRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const currentXP = userDoc.data().xp || 0;
      await updateDoc(userRef, {
        xp: currentXP + xp
      });
    } else {
      // Create user doc if it doesn't exist
      await addDoc(collection(db, 'users'), {
        uid: user.uid,
        xp: xp,
        created_at: serverTimestamp()
      });
    }
  }
};
