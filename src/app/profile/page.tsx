'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getReservationsForUser } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

type Reservation = Awaited<ReturnType<typeof getReservationsForUser>>[0];

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    async function fetchReservations() {
      if (user) {
        setLoadingReservations(true);
        try {
            const userReservations = await getReservationsForUser(user.uid);
            setReservations(userReservations);
        } catch (error) {
            console.error("Failed to fetch reservations:", error);
        } finally {
            setLoadingReservations(false);
        }
      }
    }
    
    fetchReservations();
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12 md:py-16">
      <div className="flex flex-col items-center gap-4 md:flex-row md:items-start">
        <Avatar className="h-24 w-24">
          <AvatarImage src={user.photoURL || undefined} alt={user.displayName || user.email || ''} />
          <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-bold">{user.displayName || 'Bienvenido'}</h1>
          <p className="text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="mt-12">
        <h2 className="text-2xl font-bold tracking-tight">Mis Reservas</h2>
        {loadingReservations ? (
           <div className="flex justify-center mt-8">
             <Loader2 className="h-8 w-8 animate-spin" />
           </div>
        ) : reservations.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-8">
            {reservations.map((reservation) => (
              <Card key={reservation.id} className="flex flex-col md:flex-row overflow-hidden">
                <div className="relative w-full md:w-1/3 aspect-[3/2]">
                   <Image
                      src={reservation.vehicleImage}
                      alt={reservation.vehicleName}
                      fill
                      className="object-cover"
                   />
                </div>
                <div className="flex flex-col justify-between p-6 md:w-2/3">
                    <div>
                        <CardTitle className="text-xl">{reservation.vehicleName}</CardTitle>
                        <CardDescription>{reservation.vehicleModel}</CardDescription>
                        <p className="mt-4 text-sm text-muted-foreground">
                            Reservado por: <span className="font-medium text-foreground">{reservation.name}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Desde: <span className="font-medium text-foreground">{format(new Date(reservation.startDate), 'PPP', { locale: es })}</span>
                        </p>
                         <p className="text-sm text-muted-foreground">
                            Hasta: <span className="font-medium text-foreground">{format(new Date(reservation.endDate), 'PPP', { locale: es })}</span>
                        </p>
                    </div>
                     <p className="mt-4 text-xs text-muted-foreground">
                        ID de Reserva: {reservation.id}
                    </p>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-muted-foreground">Aún no has realizado ninguna reserva.</p>
        )}
      </div>
    </div>
  );
}
