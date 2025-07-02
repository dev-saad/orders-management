"use server";

const Home = async ({}: // searchParams,
{
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 // const { search, dateRange } = await searchParams;
 // const parsedDateRange = dateRange && JSON.parse(dateRange);
 // const orders = await getOrders({
 //  searchTerm: search,
 //  dateRange: parsedDateRange,
 // });
 // const customers = await getCustomers();
 // const products = await getProducts({});
 return <div className="flex flex-col gap-7"></div>;
};

export default Home;
