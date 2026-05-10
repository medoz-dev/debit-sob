
"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, onSnapshot, Timestamp } from 'firebase/firestore';
import type { UserData } from '@/lib/types';

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, userData: null, isLoading: true });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        try {
          // 1. Vérification ponctuelle initiale pour création si nécessaire
          const docSnap = await getDoc(userDocRef);
          
          if (!docSnap.exists()) {
            // Uniquement pour un nouvel utilisateur réel
            const creationTime = firebaseUser.metadata.creationTime ? new Date(firebaseUser.metadata.creationTime) : new Date();
            const newUser: Omit<UserData, 'createdAt'> = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: firebaseUser.displayName || firebaseUser.email || '',
              finAbonnement: null, // Initialement null pour essai gratuit
              preferences: {
                font: 'font-body',
              },
              security: {
                failedAttempts: 0,
                isLocked: false,
              }
            };
            // On utilise merge: true par sécurité extrême
            await setDoc(userDocRef, { ...newUser, createdAt: Timestamp.fromDate(creationTime) }, { merge: true });
          }

          // 2. Mise en place de l'écouteur en temps réel (SANS bloc creation)
          const unsubscribeSnapshot = onSnapshot(userDocRef, (currentDocSnap) => {
            if (currentDocSnap.exists()) {
              setUserData(currentDocSnap.data() as UserData);
            }
            setIsLoading(false);
          }, (error) => {
            console.error("Erreur avec l'écouteur de données utilisateur:", error);
            setIsLoading(false);
          });

          return () => unsubscribeSnapshot();

        } catch (error) {
          console.error("Erreur lors de l'initialisation de l'utilisateur:", error);
          setIsLoading(false);
        }

      } else {
        // Déconnexion
        setUser(null);
        setUserData(null);
        setIsLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
