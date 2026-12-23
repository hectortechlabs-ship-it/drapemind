import AsyncStorage from "@react-native-async-storage/async-storage";
import { themes } from "@drapemind/design-tokens";
import { colorScheme, useColorScheme, vars } from "nativewind";
import type { ReactNode } from "react";
import { View } from "react-native";

const rgb = (h: string) => `${parseInt(h.slice(1, 3), 16)} ${parseInt(h.slice(3, 5), 16)} ${parseInt(h.slice(5, 7), 16)}`;
const build = (t: object) => vars(Object.fromEntries(Object.entries(t).map(([k, v]) => [`--${k}`, rgb(v as string)])));
export const themeVars = { light: build(themes.light), dark: build(themes.dark) };
export const useTheme = () => { const s = useColorScheme().colorScheme ?? "light"; return { dark: s === "dark", c: themes[s] }; };
export type ThemeChoice = "system" | "light" | "dark";
export const setTheme = (t: ThemeChoice) => { colorScheme.set(t); void AsyncStorage.setItem("theme", t); };
export const loadTheme = async () => { const t = await AsyncStorage.getItem("theme"); if (t === "light" || t === "dark") colorScheme.set(t); };
export const ThemeRoot = ({ children }: { children: ReactNode }) => { const { dark } = useTheme(); return <View style={themeVars[dark ? "dark" : "light"]} className="flex-1 bg-bg">{children}</View>; };
