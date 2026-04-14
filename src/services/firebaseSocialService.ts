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
import { db, auth } from './firebase';

export const firebaseSocialService = {
  getWeeklyChallengeCompletions: async () => {
    const user = auth.currentUser;
    if (!user) return [];

    const q = query(
      collection(db, 'social_challenge_completions'),
      where('user_id', '==', user.uid)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  claimWeeklyChallengeXP: async (challengeId: number, week: number, year: number, xp: number) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    // 1. Record completion
    await addDoc(collection(db, 'social_challenge_completions'), {
      user_id: user.uid,
      challenge_id: challengeId,
      week_number: week,
      year: year,
      completed_at: serverTimestamp(),
      xp_claimed: true
    });

    // 2. Award XP (This would ideally be a transaction or cloud function, but we'll do it client-side for now)
    // We need to find the user document. In this app, users might be in Supabase.
    // If they are in Firebase, we update them there.
    const userRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const currentXP = userDoc.data().xp || 0;
      await updateDoc(userRef, {
        xp: currentXP + xp
      });
    }
  }
};
