import { Metadata } from 'next';
import { getVehicles } from '@/lib/actions';
import { VehicleCard } from '@/components/VehicleCard';

export const metadata: Metadata = {
  title: 'Catálogo de Vehículos - AutoFlex',
  description: 'Explora nuestra completa gama de vehículos de alquiler. Encuentra el auto perfecto para tu próximo viaje.',
};

// Revalidate every 60 seconds to catch updates from the admin panel
export const revalidate = 60;

export default async function CatalogPage() {
  const vehicles = await getVehicles();

  return (
    <div className="container mx-auto py-12 md:py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl font-headline">
          Nuestro Catálogo de Vehículos
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-lg">
          Calidad, confort y estilo en cada uno de nuestros autos. Elige el tuyo.
        </p>
      </div>
      {vehicles.length > 0 ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
        </div>
      ) : (
        <p className="text-center text-muted-foreground">No hay vehículos disponibles en este momento.</p>
      )}
    </div>
  );
}
