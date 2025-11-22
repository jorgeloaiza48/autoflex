import { Metadata } from 'next';
import { ReservationForm } from '@/components/ReservationForm';

export const metadata: Metadata = {
  title: 'Reservar Vehículo - AutoFlex',
  description: 'Completa tu reservación de forma rápida y segura.',
};

interface BookPageProps {
  searchParams?: {
    vehicleId?: string;
  };
}

export default function BookPage({ searchParams }: BookPageProps) {
  const vehicleId = searchParams?.vehicleId;

  return (
    <div className="container mx-auto py-12 md:py-16 bg-background">
        <div className="flex justify-center">
            <ReservationForm defaultVehicleId={vehicleId} />
        </div>
    </div>
  );
}
