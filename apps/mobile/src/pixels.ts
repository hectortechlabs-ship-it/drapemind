import { AlphaType, ColorType, ImageFormat, Skia } from "@shopify/react-native-skia";
import type { Pixels } from "@drapemind/recommendation-engine";

const info = (width: number, height: number) => ({ width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
export async function readPixels(base64: string): Promise<Pixels | null> {
  const img = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(base64)); if (!img) return null;
  const width = img.width(), height = img.height(), data = img.readPixels(0, 0, info(width, height));
  return data ? { data: data as Uint8Array, width, height } : null;
}
export async function encode(p: Pixels): Promise<string | null> {
  const img = Skia.Image.MakeImage(info(p.width, p.height), Skia.Data.fromBytes(new Uint8Array(p.data.buffer)), p.width * 4);
  return img?.encodeToBase64(ImageFormat.WEBP, 88) ?? null;
}
