import Image from 'next/image';
import Link from 'next/link';
import type { Vehicle } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface VehicleCardProps {
  vehicle: Vehicle;
}

export function VehicleCard({ vehicle }: VehicleCardProps) {
  return (
    <Card className="flex flex-col overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
      <CardHeader className="p-0">
        <div className="relative aspect-[3/2] w-full">
          <Image
            src={vehicle.imageUrl}
            alt={vehicle.name}
            data-ai-hint={vehicle.imageHint}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-6">
        <CardTitle className="text-xl font-headline">{vehicle.name}</CardTitle>
        <CardDescription className="mt-2 text-base text-muted-foreground">
          {vehicle.description}
        </CardDescription>
        <div className="mt-4 font-semibold text-lg text-primary">
          ${vehicle.pricePerDay} <span className="text-sm font-normal text-muted-foreground">por día</span>
        </div>
      </CardContent>
      <CardFooter className="p-6 pt-0">
        <Button asChild className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
          <Link href={`/book?vehicleId=${vehicle.id}`}>Reservar</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
