export interface CategoryItem {
  id: string;
  label: string;
  iconKey: string;
}

export const CATEGORIES: CategoryItem[] = [
  { id: "All", label: "Icons", iconKey: "sparkles" },
  { id: "Amazing views", label: "Amazing views", iconKey: "mountain" },
  { id: "Beachfront", label: "Beachfront", iconKey: "umbrella" },
  { id: "Cabins", label: "Cabins", iconKey: "cabin" },
  { id: "Countryside", label: "Countryside", iconKey: "trees" },
  { id: "Tiny homes", label: "Tiny homes", iconKey: "home" },
  { id: "Treehouses", label: "Treehouses", iconKey: "tree" },
  { id: "Islands", label: "Islands", iconKey: "palmtree" },
  { id: "Design", label: "Design", iconKey: "compass" },
  { id: "Amazing pools", label: "Amazing pools", iconKey: "waves" },
  { id: "Camping", label: "Camping", iconKey: "tent" },
  { id: "Farms", label: "Farms", iconKey: "tractor" },
  { id: "Lakefront", label: "Lakefront", iconKey: "anchor" },
  { id: "Mansions", label: "Mansions", iconKey: "landmark" },
  { id: "Castles", label: "Castles", iconKey: "castle" },
  { id: "Trending", label: "Trending", iconKey: "flame" },
  { id: "OMG!", label: "OMG!", iconKey: "ufo" },
];

export const PROPERTY_TYPES = [
  "House",
  "Apartment",
  "Cabin",
  "Villa",
  "Treehouse",
  "Beachfront",
  "Tiny home",
  "Castle",
  "Farm",
  "Dome",
  "Houseboat",
  "Mansion",
] as const;

export const PLACE_TYPES = [
  { value: "any", label: "Any type" },
  { value: "Room", label: "Room" },
  { value: "Entire home", label: "Entire home" },
] as const;

export const SUGGESTED_DESTINATIONS = [
  { name: "Nearby", subtitle: "Find what's around you", query: "" },
  { name: "Malibu, California", subtitle: "Beachfront & ocean cliffs", query: "Malibu" },
  { name: "Oia, Greece", subtitle: "Iconic caldera sunsets", query: "Oia" },
  { name: "Kyoto, Japan", subtitle: "Traditional cedar stays", query: "Kyoto" },
  { name: "Paris, France", subtitle: "Art, architecture & cafes", query: "Paris" },
  { name: "Lake Como, Italy", subtitle: "Lakeside villas & boats", query: "Bellagio" },
  { name: "Big Sur, California", subtitle: "Redwoods & coastal views", query: "Big Sur" },
  { name: "Tulum, Mexico", subtitle: "Jungle & Caribbean beaches", query: "Tulum" },
] as const;

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "Malibu": { lat: 34.0365, lng: -118.6788 },
  "Los Angeles": { lat: 34.0522, lng: -118.2437 },
  "San Francisco": { lat: 37.7749, lng: -122.4194 },
  "New York": { lat: 40.7128, lng: -74.0060 },
  "Paris": { lat: 48.8566, lng: 2.3522 },
  "London": { lat: 51.5074, lng: -0.1278 },
  "Tokyo": { lat: 35.6762, lng: 139.6503 },
  "Kyoto": { lat: 35.0116, lng: 135.7681 },
  "Barcelona": { lat: 41.3874, lng: 2.1686 },
  "Lisbon": { lat: 38.7223, lng: -9.1393 },
  "Amsterdam": { lat: 52.3676, lng: 4.9041 },
  "Rome": { lat: 41.9028, lng: 12.4964 },
  "Aspen": { lat: 39.1911, lng: -106.8175 },
  "Joshua Tree": { lat: 34.1347, lng: -116.3131 },
  "Tulum": { lat: 20.2114, lng: -87.4654 },
  "Banff": { lat: 51.1784, lng: -115.5708 },
};
