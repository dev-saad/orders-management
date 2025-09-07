"use client";

import { Area } from "@/app/api/cities/[cityId]/areas/route";
import { City } from "@/app/api/cities/route";
import CustomCombobox from "@/components/global/CustomCombobox";
import { FormField } from "@/components/ui/form";
import { getAreasByCityId, getCities } from "@/lib/api/server/location";
import { useEffect, useMemo, useState } from "react";
import type {
 Control,
 FieldPath,
 FieldPathValue,
 FieldValues,
 UseFormReturn,
} from "react-hook-form";

export type CityAreaFieldsProps<TFormValues extends FieldValues> = {
 form: UseFormReturn<TFormValues>;

 /** where to store the CITY name (string) in your form, e.g. "customerCity" */
 cityName: FieldPath<TFormValues>;
 /** where to store the CITY id (number | undefined), e.g. "customerCityId" */
 cityId: FieldPath<TFormValues>;

 /** where to store the AREA name (string | undefined), e.g. "customerArea" */
 areaName: FieldPath<TFormValues>;
 /** where to store the AREA id (number | undefined), e.g. "customerAreaId" */
 areaId: FieldPath<TFormValues>;

 /** optionally pass cities from server; if omitted, component fetches them */
 cities?: City[];
 labels?: { city?: string; area?: string };
 required?: { city?: boolean; area?: boolean };
 emptyMessageWhenNoCity?: string;
};

export default function CityAreaFields<TFormValues extends FieldValues>({
 form,
 cityName,
 cityId,
 areaName,
 areaId,
 cities: citiesProp,
 labels,
 required,
 emptyMessageWhenNoCity = "You haven't selected a city yet",
}: CityAreaFieldsProps<TFormValues>) {
 const [cities, setCities] = useState<City[]>(() => citiesProp ?? []);
 const [areas, setAreas] = useState<Area[]>([]);

 // helper so setValue stays type-safe for any field path
 function setVal<N extends FieldPath<TFormValues>>(
  name: N,
  value: FieldPathValue<TFormValues, N>
 ) {
  form.setValue(name, value, { shouldDirty: true });
 }

 const selectedCityId = form.watch(cityId) as unknown as number | undefined;

 useEffect(() => {
  let mounted = true;
  (async () => {
   if (citiesProp?.length) return;
   const res = await getCities().catch(() => null);
   if (mounted && res?.rows?.length) setCities(res.rows);
  })();
  return () => {
   mounted = false;
  };
 }, [citiesProp]);

 useEffect(() => {
  let mounted = true;
  (async () => {
   if (!selectedCityId) {
    if (mounted) setAreas([]);
    return;
   }
   const res = await getAreasByCityId(Number(selectedCityId)).catch(() => null);
   if (mounted) setAreas(res?.rows ?? []);
  })();
  return () => {
   mounted = false;
  };
 }, [selectedCityId]);

 const cityItems = useMemo(
  () =>
   cities.map((c) => ({
    id: c.id,
    label: c.name,
    value: c.name,
   })),
  [cities]
 );

 const areaItems = useMemo(
  () =>
   areas.map((a) => ({
    id: a.id,
    label: a.name,
    value: a.name,
   })),
  [areas]
 );

 return (
  <>
   {/* City */}
   <FormField
    control={form.control as unknown as Control<TFormValues>}
    name={cityName}
    render={({ field }) => (
     <CustomCombobox
      items={cityItems}
      onSelect={async ({ id, label }) => {
       // reset area when city changes
       setVal(
        areaName,
        undefined as FieldPathValue<TFormValues, typeof areaName>
       );
       setVal(areaId, undefined as FieldPathValue<TFormValues, typeof areaId>);
       // set city id + name
       setVal(cityId, Number(id) as FieldPathValue<TFormValues, typeof cityId>);
       field.onChange(label); // store city name string
      }}
      unselectable="off"
      placeholder="Select customer city"
      searchPlaceholder="Search city"
      label={labels?.city ?? "City"}
      formType="form"
      field={field}
      required={required?.city ?? true}
      modal
     />
    )}
   />

   {/* Area */}
   <FormField
    control={form.control as unknown as Control<TFormValues>}
    name={areaName}
    render={({ field }) => (
     <CustomCombobox
      items={areaItems}
      onSelect={({ id, label }) => {
       setVal(areaId, Number(id) as FieldPathValue<TFormValues, typeof areaId>);
       field.onChange(label); // store area name string
      }}
      placeholder="Select customer area"
      searchPlaceholder="Search area"
      label={labels?.area ?? "Area"}
      formType="form"
      field={field}
      emptyMessage={
       selectedCityId ? "There seems to be a problem" : emptyMessageWhenNoCity
      }
      required={required?.area ?? true}
      modal
     />
    )}
   />
  </>
 );
}
