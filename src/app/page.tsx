import { HomePage } from "@/components/home/HomePage";
import { JsonLd } from "@/components/seo/JsonLd";
import { listAgencyPickupLocations } from "@/lib/agencies/pickup-locations";
import { getCachedPublicHomePayload } from "@/lib/cache/public-data";
import { toPickupLocation } from "@/lib/booking-options";
import { getSupportEmail, getSupportPhone } from "@/lib/customer-support/config";
import { organizationNode, websiteNode, withJsonLdGraph } from "@/lib/seo/json-ld";

export const revalidate = 60;

export default async function Home() {
  try {
    const [initialHomeData, pickups, supportPhone, supportEmail] = await Promise.all([
      getCachedPublicHomePayload(),
      listAgencyPickupLocations(),
      getSupportPhone(),
      getSupportEmail(),
    ]);
    const jsonLd = withJsonLdGraph([
      organizationNode({ phone: supportPhone, email: supportEmail }),
      websiteNode(),
    ]);

    return (
      <>
        <JsonLd data={jsonLd} />
        <HomePage
          initialHomeData={initialHomeData}
          initialPickupAgencies={pickups.map(toPickupLocation)}
        />
      </>
    );
  } catch (error) {
    console.error("[home] SSR payload", error);
    const [supportPhone, supportEmail] = await Promise.all([getSupportPhone(), getSupportEmail()]);
    return (
      <>
        <JsonLd
          data={withJsonLdGraph([
            organizationNode({ phone: supportPhone, email: supportEmail }),
            websiteNode(),
          ])}
        />
        <HomePage />
      </>
    );
  }
}
