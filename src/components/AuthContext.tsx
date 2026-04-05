import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthReady: boolean;
  signIn: (user: User, role?: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn("Auth initialization timed out (10s). Forcing loading to false.");
        setLoading(false);
        setIsAuthReady(true);
      }
    }, 10000);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("Auth state changed:", firebaseUser ? "User logged in" : "No user");
      clearTimeout(timeout);
      try {
        setUser(firebaseUser);
        if (firebaseUser) {
          console.log("Fetching profile for UID:", firebaseUser.uid);
          const profileRef = doc(db, 'users', firebaseUser.uid);
          const profileDoc = await getDoc(profileRef);
          const isMasterAdmin = firebaseUser.email === "yeabtsegaassefa2@gmail.com";

          if (profileDoc.exists()) {
            const existingData = profileDoc.data() as UserProfile;
            if (isMasterAdmin && existingData.role !== 'admin') {
              // Auto-upgrade master admin
              await setDoc(profileRef, { ...existingData, role: 'admin', approved: true }, { merge: true });
              setProfile({ ...existingData, role: 'admin', approved: true });
            } else {
              setProfile(existingData);
            }
          } else {
            console.warn("No profile found for user in Firestore.");
            setProfile(null);
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error("Auth initialization error (Firestore fetch):", err);
      } finally {
        setLoading(false);
        setIsAuthReady(true);
      }
    }, (error) => {
      console.error("onAuthStateChanged error:", error);
      setLoading(false);
      setIsAuthReady(true);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  const signIn = async (firebaseUser: User, role: UserRole = 'student') => {
    const profileRef = doc(db, 'users', firebaseUser.uid);
    const profileDoc = await getDoc(profileRef);
    const isMasterAdmin = firebaseUser.email === "yeabtsegaassefa2@gmail.com";
    
    if (!profileDoc.exists()) {
      const newProfile: UserProfile = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || 'User',
        role: isMasterAdmin ? 'admin' : role,
        approved: isMasterAdmin,
        createdAt: new Date().toISOString(),
      };
      await setDoc(profileRef, {
        ...newProfile,
        createdAt: serverTimestamp(),
      });
      setProfile(newProfile);
    } else {
      const existingData = profileDoc.data() as UserProfile;
      // If it's the master admin, ensure they have the admin role even if they signed up differently before
      if (isMasterAdmin && existingData.role !== 'admin') {
        await setDoc(profileRef, { ...existingData, role: 'admin', approved: true }, { merge: true });
        setProfile({ ...existingData, role: 'admin', approved: true });
      } else {
        setProfile(existingData);
      }
    }
    setUser(firebaseUser);
  };

  const signOut = async () => {
    await auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
