import { useLocale } from "@drapemind/api-client";
import { translator } from "@drapemind/utilities";
import { Empty, Screen } from "@/ui";
/** Needs the face matching that only the website has so far (apps/web/lib/pose.ts). */
export default function TryOn() {
  const t = translator(useLocale());
  return <Screen title={t("tryon")}><Empty title="Not available yet">See your outfits on your own photo on the DrapeMind website. It is not in the phone app yet.</Empty></Screen>;
}
