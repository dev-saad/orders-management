import { City } from "country-state-city";

export const cities = City.getCitiesOfCountry("BD")?.map((city) => ({
 label: city.name,
 value: city.name,
}));
