
"use client";

import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from './ui/button';
import { Loader2 } from 'lucide-react';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';


const publicPaths = ['/login', '/payment-status', '/', '/verify'];
const publicPrefixes = ['/v/']; // Chemins de vérification publique

const CONTACT_PHONE = "+22961170017";

function SubscriptionBlockPage({ message, title }: { message: string, title: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="text-2xl text-destructive">{title}</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="py-4">
          <p className="text-muted-foreground mb-4">Contactez Melchior Codex pour obtenir de l'aide.</p>
          <div className="flex flex-col gap-2">
            <a href={`https://wa.me/${CONTACT_PHONE.replace(/\+/g, '')}`} target="_blank" rel="noopener noreferrer">
              <Button className="w-full bg-green-500 hover:bg-green-600">
                Contacter sur WhatsApp
              </Button>
            </a>
            <a href="mailto:melchiorganglo@gmail.com">
              <Button variant="outline" className="w-full">
                Envoyer un Email
              </Button>
            </a>
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-1 pt-6 text-xs text-muted-foreground">
          <p><strong>Contact:</strong> {CONTACT_PHONE}</p>
          <p><strong>Email:</strong> melchiorganglo@gmail.com</p>
        </CardFooter>
      </Card>
    </main>
  );
}


export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, userData, isLoading: authLoading } = useAuth();
  const { isSubscriptionActive } = useSubscriptionStatus();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authLoading) {
      return; 
    }

    const isPublicPath = publicPaths.includes(pathname) || publicPrefixes.some(prefix => pathname.startsWith(prefix));
    
    if (!user) {
      if (!isPublicPath) {
        router.push('/login');
      }
      return;
    }
    
    // User is logged in
    if (isPublicPath && pathname === '/login') {
      router.push('/dashboard');
      return;
    }
  }, [user, authLoading, router, pathname]);


  const isChecking = authLoading || (user && !userData);
  const isPublicPath = publicPaths.includes(pathname) || publicPrefixes.some(prefix => pathname.startsWith(prefix));

  // Loading screen while auth and user data are being fetched
  if (isChecking && !isPublicPath) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-4 text-lg text-muted-foreground">Vérification de l'accès...</p>
        </div>
    );
  }

  // If user is not logged in
  if (!user) {
    if (isPublicPath) {
      return <>{children}</>;
    }
    return null;
  }

  // User is logged in.
  if (isPublicPath && pathname === '/login') {
      return null;
  }
  
  // Account lock check
  if (userData?.security?.isLocked) {
      return <SubscriptionBlockPage title="Compte Bloqué" message="Votre compte a été bloqué après plusieurs tentatives infructueuses." />;
  }
  
  // Public paths allowed even for logged in users
  if (isPublicPath) {
      return <>{children}</>;
  }

  if (isSubscriptionActive) {
    return <>{children}</>;
  }

  return <SubscriptionBlockPage title="Abonnement Expiré" message="Votre abonnement ou votre période d'essai est terminé. Veuillez contacter l'administration." />;
}
