import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getHeroImage } from '@/lib/placeholder-images';
import { getVehicles } from '@/lib/actions';
import { ArrowRight, Search, Calendar, Car } from 'lucide-react';
import { VehicleCard } from '@/components/VehicleCard';

export const revalidate = 60; // Revalidate every 60 seconds

export default async function Home() {
  const heroImage = getHeroImage();
  const vehicles = await getVehicles();
  const featuredVehicles = vehicles.slice(0, 3);

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative w-full h-[60vh] md:h-[80vh]">
          <Image
            src={heroImage.imageUrl}
            alt={heroImage.imageHint}
            data-ai-hint={heroImage.imageHint}
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative container mx-auto h-full flex flex-col items-center justify-center text-center text-white">
            <h1 className="text-4xl font-bold tracking-tight md:text-6xl lg:text-7xl font-headline">
              Tu Aventura Comienza Aquí
            </h1>
            <p className="mt-4 max-w-2xl text-lg md:text-xl text-primary-foreground/80">
              Descubre la libertad de la carretera con nuestra flota de vehículos premium. Reserva fácil y rápido.
            </p>
            <Button asChild size="lg" className="mt-8 bg-accent hover:bg-accent/90 text-accent-foreground">
              <Link href="/catalog">
                Ver Catálogo <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-16 md:py-24 bg-background">
          <div className="container mx-auto">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl font-headline">
                Reserva en 3 Sencillos Pasos
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-lg">
                Alquilar un auto nunca ha sido tan fácil.
              </p>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                  <Search className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">1. Elige tu vehículo</h3>
                <p className="mt-2 text-muted-foreground">Explora nuestro catálogo y encuentra el auto perfecto para tus necesidades.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                  <Calendar className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">2. Selecciona las fechas</h3>
                <p className="mt-2 text-muted-foreground">Indica cuándo necesitas el vehículo y completa tus datos en nuestro formulario.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                  <Car className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">3. Disfruta tu viaje</h3>
                <p className="mt-2 text-muted-foreground">Recoge tu auto y comienza tu aventura. ¡Así de simple!</p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Vehicles Section */}
        <section id="featured" className="py-16 md:py-24 bg-secondary/50">
          <div className="container mx-auto">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl font-headline">
                Vehículos Destacados
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-lg">
                Una selección de nuestros autos más populares, listos para ti.
              </p>
            </div>
            {featuredVehicles.length > 0 ? (
                <div className="mt-12 grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {featuredVehicles.map((vehicle) => (
                    <VehicleCard key={vehicle.id} vehicle={vehicle} />
                ))}
                </div>
            ) : (
                <p className="mt-12 text-center text-muted-foreground">No hay vehículos destacados disponibles.</p>
            )}
            <div className="mt-12 text-center">
              <Button asChild size="lg" variant="outline">
                <Link href="/catalog">
                  Ver todos los vehículos <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
