import { useEntitlements, useLocale } from "@drapemind/api-client";
import { translator } from "@drapemind/utilities";
import { Loading, Meter, Note, Problem, Screen } from "@/ui";
const METERS: [string, string][] = [["outfits", "Rounds of looks today"], ["vision", "Photos recognised today"], ["stylist", "Messages to Drapa today"], ["colour_monthly", "Colour readings this month"], ["tryon", "Outfits on your photo today"]];
export default function Plan() {
  const q = useEntitlements(), t = translator(useLocale()), e = q.data;
  return <Screen title={t("subscription")} note={e && `You are on ${e.name}.`}>{!e ? q.isError ? <Problem error={q.error} retry={() => void q.refetch()} /> : <Loading /> : <><Meter label="Pieces in your wardrobe" value={(e.items / e.limits.items) * 100} note={`${e.items} of ${e.limits.items}`} />{METERS.filter(([k]) => e.limits[k]).map(([k, l]) => <Meter key={k} label={l} value={((e.usage[k] ?? 0) / e.limits[k]) * 100} note={`${e.usage[k] ?? 0} of ${e.limits[k]}`} />)}<Note>Plans cannot be changed in the app yet. If you already have a paid plan, everything it includes works here.</Note></>}</Screen>;
}
