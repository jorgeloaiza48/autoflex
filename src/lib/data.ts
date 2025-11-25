import type { Vehicle } from './types';
import { PlaceHolderImages } from './placeholder-images';
import { getVehicles } from './actions';

const getImage = (id: string) => {
    const img = PlaceHolderImages.find(p => p.id === id);
    if (!img) {
        return {
            imageUrl: 'https://placehold.co/600x400',
            imageHint: 'placeholder'
        };
    }
    return {
        imageUrl: img.imageUrl,
        imageHint: img.imageHint
    };
}

export const vehicles: Vehicle[] = [
  {
    id: '1',
    name: 'Sedán Elegance',
    model: 'Modelo S',
    pricePerDay: 75,
    description: 'Experimenta el lujo y la comodidad con nuestro sedán premium, perfecto para negocios o placer.',
    imageUrl: getImage('sedan_moderno').imageUrl,
    imageHint: getImage('sedan_moderno').imageHint,
  },
  {
    id: '2',
    name: 'SUV Aventura',
    model: 'Modelo X',
    pricePerDay: 90,
    description: 'Espacio y versatilidad para toda la familia. Ideal para escapadas de fin de semana y viajes largos.',
    imageUrl: getImage('suv_familiar').imageUrl,
    imageHint: getImage('suv_familiar').imageHint,
  },
  {
    id: '3',
    name: 'Deportivo Pura Pasión',
    model: 'Modelo R',
    pricePerDay: 150,
    description: 'Siente la adrenalina al volante de este potente deportivo. Una experiencia de conducción inolvidable.',
    imageUrl: getImage('deportivo_rojo').imageUrl,
    imageHint: getImage('deportivo_rojo').imageHint,
  },
  {
    id: '4',
    name: 'Compacto Urbano',
    model: 'Modelo C',
    pricePerDay: 50,
    description: 'Ágil, eficiente y fácil de aparcar. La solución perfecta para moverte por la ciudad con estilo.',
    imageUrl: getImage('compacto_ciudad').imageUrl,
    imageHint: getImage('compacto_ciudad').imageHint,
  },
  {
    id: '5',
    name: 'Convertible Freedom',
    model: 'Modelo Cabrio',
    pricePerDay: 120,
    description: 'Disfruta del sol y la brisa. El coche perfecto para sentir la libertad en cada kilómetro.',
    imageUrl: getImage('convertible_lujo').imageUrl,
    imageHint: getImage('convertible_lujo').imageHint,
  },
  {
    id: '6',
    name: 'Van Familiar XL',
    model: 'Modelo V',
    pricePerDay: 110,
    description: 'Máximo espacio y confort para grupos grandes. Viaja con todos tus amigos o familiares sin preocupaciones.',
    imageUrl: getImage('furgoneta_espaciosa').imageUrl,
    imageHint: getImage('furgoneta_espaciosa').imageHint,
  },
];

export let featuredVehicles = vehicles.slice(0, 3);

// This function now depends on the database, so it must be async.
// However, to avoid breaking components that use it synchronously,
// we will fetch the data and update the module-level variables.
// This is a common pattern for data that changes infrequently.
async function updateVehicles() {
    const dbVehicles = await getVehicles();
    featuredVehicles = dbVehicles.slice(0,3);
}

// updateVehicles();


export const getVehicleById = (id: string): Vehicle | undefined => {
  return vehicles.find(v => v.id === id);
}

export const getHeroImage = () => {
    const img = PlaceHolderImages.find(p => p.id === 'hero_image');
    if (!img) {
        return {
            imageUrl: 'https://placehold.co/1920x1080',
            imageHint: 'placeholder'
        };
    }
    return {
        imageUrl: img.imageUrl,
        imageHint: img.imageHint
    };
}
