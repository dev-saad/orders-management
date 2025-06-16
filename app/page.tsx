const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { search, dateRange } = await searchParams;
 const parsedDateRange = dateRange && JSON.parse(dateRange);
 // const data = await getOrders({
 //  searchTerm: search,
 //  dateRange: parsedDateRange,
 // });
 return (
  <div className="container py-10 sm:py-30 flex flex-col gap-7">
   {parsedDateRange}
   {search}
   {/* <OrderInputs />
   <Separator />
   <OrdersContent data={data} /> */}
  </div>
 );
};

export default Home;
