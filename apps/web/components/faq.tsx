export const FAQ: [string, string][] = [
  ["Do I have to photograph everything I own?", "No. Two tops, two bottoms and one pair of shoes are enough for the first looks. You can also type pieces in without a photo and they appear as drawings in their real colours."],
  ["Who can see my photos?", "Only you. They are kept in private storage and opened with links that expire within an hour. Our administrators have no screen for browsing them. If you share a wardrobe, that person sees cut-outs, never the originals."],
  ["Do you train AI on my pictures?", "No. There is a separate switch for that in Settings, it is off, and we do not train any model today."],
  ["How is the purchase score worked out?", "By fixed rules, not a mood. It counts how many looks the piece would add that you cannot make now, how much of your wardrobe it matches, whether you own something like it, and how well it suits your colours, style and seasons. The full breakdown is shown every time."],
  ["Why does it tell me not to buy things?", "Because most of the time you do not need to. We take no commission from any shop, so the answer costs us nothing."],
  ["Does it work with Indian clothes?", "Yes. Kurtas, kurtis, sarees, blouses, lehengas, sherwanis and dupattas have their own rules, so a saree looks for its blouse and a wedding does not get jeans."],
  ["Is virtual try-on accurate?", "It shows colour and general shape on your photo. It is an AI picture and cannot tell you how a garment will fit."],
  ["Can I leave?", "Yes. Settings has a full download of your data and a button that deletes your account and every photo in it."],
];
export const Faq = () => <div className="divide-y divide-line border-y border-line">{FAQ.map(([q, a]) => <details key={q} className="group py-1"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 font-serif text-xl [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-2xl text-gold transition-transform duration-300 group-open:rotate-45">+</span></summary><p className="max-w-prose pb-5 text-muted">{a}</p></details>)}</div>;
