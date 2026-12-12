// QR lokasi acara (link Google Maps undangan) sebagai SVG, warna hijau undangan, latar transparan.
import QRCode from "qrcode";
import { config as c } from "@/lib/invitation/config";
import { safeUrl } from "@/lib/invitation/links";

export async function mapQrSvg(): Promise<string> {
  const url = safeUrl(c.mapUrl);
  if (!url) return "";
  return QRCode.toString(url, { type: "svg", margin: 0, color: { dark: "#304c35", light: "#00000000" } });
}
