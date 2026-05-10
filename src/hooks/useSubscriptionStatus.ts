
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { addDays, isBefore, format } from 'date-fns';
import { fr } from 'date-fns/locale';

export function useSubscriptionStatus() {
    const { user, userData } = useAuth();

    const [status, setStatus] = useState<'active' | 'trial' | 'expired'>('expired');
    const [expiryDate, setExpiryDate] = useState<Date | null>(null);
    const [isSubscriptionActive, setIsSubscriptionActive] = useState(false);
    const [planName, setPlanName] = useState('Expiré');
    const [expiryText, setExpiryText] = useState("Votre abonnement ou essai est terminé.");
    const [isTrial, setIsTrial] = useState(false);

    useEffect(() => {
        if (!userData || !user) {
            setStatus('expired');
            setExpiryDate(null);
            setIsSubscriptionActive(false);
            setPlanName('Expiré');
            setExpiryText("Votre abonnement ou essai est terminé.");
            setIsTrial(false);
            return;
        }

        const today = new Date();
        const finAbonnement = userData.finAbonnement; // This is a Firestore Timestamp or null
        const createdAt = userData.createdAt; // This is a Firestore Timestamp or undefined

        // Logic is decided here, once.
        let calculatedStatus: 'active' | 'trial' | 'expired' = 'expired';
        let calculatedExpiryDate: Date | null = null;
        let calculatedPlanName = 'Expiré';
        let calculatedIsTrial = false;

        // **Step 1: Check for a paid subscription FIRST.** This is the highest priority.
        if (finAbonnement) {
            const subscriptionEndDate = finAbonnement.toDate();
            calculatedExpiryDate = subscriptionEndDate; // We have an expiry date, paid or not.
            calculatedPlanName = 'Premium';
            calculatedIsTrial = false;

            if (isBefore(today, subscriptionEndDate)) {
                // Paid subscription is currently active.
                calculatedStatus = 'active';
            } else {
                // Paid subscription has expired.
                calculatedStatus = 'expired';
            }
        } 
        // **Step 2: If NO paid subscription exists, check for a trial period.**
        else if (createdAt) {
            const trialEndDate = addDays(createdAt.toDate(), 30);
            calculatedExpiryDate = trialEndDate; // The expiry date is the end of the trial.
            calculatedPlanName = "Période d'essai";
            calculatedIsTrial = true;

            if (isBefore(today, trialEndDate)) {
                // Trial is currently active.
                calculatedStatus = 'trial';
            } else {
                // Trial has expired.
                calculatedStatus = 'expired';
            }
        }
        // **Step 3: If neither exists (should not happen for new users), it's expired.**
        else {
             calculatedStatus = 'expired';
             calculatedExpiryDate = null;
             calculatedPlanName = 'Expiré';
             calculatedIsTrial = false;
        }

        // Now, apply the calculated state.
        setStatus(calculatedStatus);
        setExpiryDate(calculatedExpiryDate);
        setIsSubscriptionActive(calculatedStatus === 'active' || calculatedStatus === 'trial');
        setPlanName(calculatedPlanName);
        setIsTrial(calculatedIsTrial);

        if (calculatedStatus !== 'expired' && calculatedExpiryDate) {
            const verb = calculatedIsTrial ? "Se termine le" : "Expire le";
            setExpiryText(`${verb} ${format(calculatedExpiryDate, 'd MMMM yyyy à HH:mm', { locale: fr })}`);
        } else {
            setExpiryText("Votre abonnement ou essai est terminé.");
        }

    }, [user, userData]);

    return { status, expiryDate, isSubscriptionActive, planName, expiryText, isTrial };
}
