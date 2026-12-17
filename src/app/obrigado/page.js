import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Pedido enviado | SGHR",
  description: "O seu pedido de demonstração foi registado.",
  robots: { index: false, follow: false },
};

export default function ObrigadoPage() {
  return (
    <main className="min-h-screen bg-[#faf8ff] px-5 py-16 sm:px-10">
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e5e6f2] bg-white p-8 text-center shadow-[0_14px_40px_rgb(19_27_46_/_9%)] sm:p-10">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#d5f2e4] text-[#12855a]">
          <CheckCircle2 size={32} />
        </div>
        <p className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.11em] text-[#4648d4]">PEDIDO REGISTADO</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#131b2e]">Obrigado pelo seu interesse.</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#6b7285]">
          Recebemos o seu pedido de demonstração. A equipa SGHR entra em contacto consigo para perceber
          o que a sua organização precisa e marcar uma apresentação.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg bg-[#002b92] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#4648d4]"
          >
            Voltar ao início
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-lg border border-[#e5e6f2] px-5 text-[13px] font-bold text-[#131b2e] transition-colors hover:border-[#002b92] hover:text-[#002b92]"
          >
            Entrar na plataforma
          </Link>
        </div>
      </div>
    </main>
  );
}
