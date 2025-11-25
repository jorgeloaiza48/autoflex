'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminReservations } from '@/components/AdminReservations';
import { AdminVehicles } from '@/components/AdminVehicles';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const adminId = process.env.NEXT_PUBLIC_FIREBASE_ADMIN_ID;

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.uid !== adminId)) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[calc(100vh-150px)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (user.uid !== adminId) {
    return (
        <div className="container mx-auto py-12 md:py-16 text-center">
            <Card className="max-w-md mx-auto">
                <CardHeader>
                    <CardTitle className="flex items-center justify-center gap-2 text-destructive">
                        <ShieldAlert className="h-6 w-6"/>
                        Acceso Denegado
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p>No tienes permiso para acceder a esta página.</p>
                </CardContent>
            </Card>
        </div>
    )
  }

  return (
    <div className="container mx-auto py-12 md:py-16">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Panel de Administración</h1>
        <p className="text-muted-foreground">Gestiona las reservas y los vehículos de la plataforma.</p>
      </div>

      <Tabs defaultValue="reservations">
        <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
          <TabsTrigger value="reservations">Reservas</TabsTrigger>
          <TabsTrigger value="vehicles">Vehículos</TabsTrigger>
        </TabsList>
        <TabsContent value="reservations">
            <AdminReservations />
        </TabsContent>
        <TabsContent value="vehicles">
            <AdminVehicles />
        </TabsContent>
      </Tabs>
    </div>
  );
}
