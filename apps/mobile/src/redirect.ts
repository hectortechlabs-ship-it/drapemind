import * as Linking from "expo-linking";
/** Must be listed under Redirect URLs in Supabase Auth: drapemind://** */
export const makeRedirectUri = () => Linking.createURL("sign-in");
