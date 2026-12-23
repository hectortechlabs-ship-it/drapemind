import type { Metadata } from "next";
import { Legal, Page } from "@/components/prose";
export const metadata: Metadata = { title: "Terms", description: "The agreement between you and DrapeMind." };
export default function Terms() { return <Page title="Terms" lead="Plain terms for a personal wardrobe. Version of December 2026."><Legal sections={[
  ["The service", ["DrapeMind helps you organise clothes, plan outfits and think about purchases. It gives styling guidance, not guarantees. Scores follow rules and can be wrong for you."]],
  ["Your content", ["Everything you upload stays yours. You let us store and process it only to run the service for you. Upload only photos you have the right to use, and no photo of another person without their consent."]],
  ["AI results", ["Recognition, colour readings, conversation and try-on pictures are produced by AI and may be mistaken. A try-on picture does not show how a garment fits. Check care labels before washing."]],
  ["Shopping", ["Links to shops open their own search pages. We do not sell the items, check stock or prices, or earn commission."]],
  ["Plans and payment", ["Paid plans renew monthly until cancelled. When you cancel, the plan runs to the end of the period you paid for and your clothes stay in your account."]],
  ["Fair use", ["Do not attack the service, try to reach other people's data, or upload unlawful or explicit images. We may close accounts that do."]],
  ["Ending", ["You can delete your account in Settings at any time. If the service closes, you will be given time to download your data."]]]} /></Page>; }
