import { money } from "@drapemind/utilities";
export const PLAN_COPY: Record<string, string[]> = {
  free: ["50 pieces", "3 rounds of looks a day", "Purchase checks, gaps, laundry, calendar and packing", "10 photo recognitions and 10 Drapa messages a day", "One colour reading a month"],
  premium: ["500 pieces", "40 rounds of looks a day", "60 photo recognitions and 60 Drapa messages a day", "10 colour readings a month"],
  pro: ["2,000 pieces", "150 rounds of looks a day", "150 photo recognitions and 200 Drapa messages a day", "25 outfits on your photo a day", "30 colour readings a month"],
};
export const PLANS = [{ id: "free", name: "Free", price_inr: 0, price_usd: 0 }, { id: "premium", name: "Premium", price_inr: 199, price_usd: 4.99 }, { id: "pro", name: "Pro", price_inr: 399, price_usd: 9.99 }];
export const priceOf = (p: { price_inr: number; price_usd: number }, india: boolean) => (p.price_inr === 0 ? "Free" : india ? money(p.price_inr) : `$${p.price_usd}`);
