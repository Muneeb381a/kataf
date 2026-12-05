import { site, whatsappDisplay } from "@/lib/config";

export function Letterhead() {
  return (
    <div className="lhead">
      {/* eslint-disable-next-line @next/next/no-img-element -- a plain image prints reliably */}
      <img src="/logo/alkausar.png" alt="" />
      <div>
        <b>Al-Kausar Computer Institute</b>
        WhatsApp {whatsappDisplay} · {site.email}
      </div>
    </div>
  );
}
