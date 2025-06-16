const Home = async ({
 searchParams,
}: {
 searchParams: Promise<{
  search: string;
  dateRange: string;
 }>;
}) => {
 const { dateRange } = await searchParams;
 // const parsedDateRange = dateRange && JSON.parse(dateRange);
 // const data = await getOrders({
 //  searchTerm: search,
 //  dateRange: parsedDateRange,
 // });
 // console.log(dateRange);
 return (
  <div className="container py-10 sm:py-30 flex flex-col gap-7">
   {dateRange}
   {/* <OrderInputs />
   <Separator />
   <OrdersContent data={data} /> */}
  </div>
 );
};

export default Home;
