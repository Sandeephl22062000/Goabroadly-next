import HomeFrame from "@/components/HomeFrame";

export const metadata = {
  title: { absolute: "GoAbroadly | Trusted Visa Partner For Your Global Dreams" },
  description: "Study, work and PR visa guidance from Ahmedabad. 25,000+ students helped, 98% visa success rate.",
};

export default function Home() {
  return (
    <>
      <h1 className="sr">GoAbroadly: Your Journey. Our Expertise. Global Opportunities.</h1>
      <HomeFrame />
    </>
  );
}
