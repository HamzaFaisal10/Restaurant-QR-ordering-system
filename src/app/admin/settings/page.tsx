import { requireAdmin } from "@/lib/admin";
import { Settings } from "@/components/admin/Settings";

export const metadata = { title: "Venue settings" };

export default async function SettingsPage() {
  const { venue: v } = await requireAdmin();
  return (
    <div className="mx-auto max-w-[1240px]">
      <Settings
        initial={{
          name: v.name,
          tagline: v.tagline,
          wifi: v.wifi,
          phone: v.phone,
          address: v.address,
          logoText: v.logoText,
          coverColor: v.coverColor,
          coverPhoto: v.coverPhoto,
          region: v.region,
          currency: v.currency,
          timezone: v.timezone,
          taxName: v.taxName,
          taxBp: v.taxBp,
          pricesIncludeTax: v.pricesIncludeTax,
          serviceBp: v.serviceBp,
          serviceEnabled: v.serviceEnabled,
          tipsEnabled: v.tipsEnabled,
          tipOptions: v.tipOptions,
          paymentMethods: v.paymentMethods,
          languages: v.languages,
          pickupEnabled: v.pickupEnabled,
          slotCapacity: v.slotCapacity,
          loyaltyEnabled: v.loyaltyEnabled,
          loyaltyTarget: v.loyaltyTarget,
          loyaltyMinOrder: v.loyaltyMinOrder,
          loyaltyReward: v.loyaltyReward,
        }}
      />
    </div>
  );
}
