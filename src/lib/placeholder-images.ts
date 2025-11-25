import data from './placeholder-images.json';

export type ImagePlaceholder = {
  id: string;
  description: string;
  imageUrl: string;
  imageHint: string;
};

export const PlaceHolderImages: ImagePlaceholder[] = data.placeholderImages;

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
