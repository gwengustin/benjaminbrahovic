import Image from "next/image";

const services = [
  "Conception visuelle",
  "Développement web",
  "Expérience utilisateur",
];

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-[#f4f1ea] font-sans dark:bg-black">
      <main className="relative flex flex-1 w-full max-w-6xl flex-col items-center justify-between px-6 py-32 sm:px-10">
        <div className="absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-[#d9ff68] blur-[110px] opacity-70" />
        <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-7 sm:px-10">
          <a href="#accueil" className="text-lg font-bold tracking-tight">
            BB<span className="text-[#68732e]">.</span>
          </a>
          <a
            href="#apropos"
            className="rounded-full border border-[#171713]/15 px-5 py-2.5 text-sm font-medium transition hover:bg-[#171713] hover:text-white"
          >
            À propos
          </a>
        </nav>

        <section
          id="accueil"
          className="relative z-10 mx-auto flex min-h-[calc(100vh-100px)] max-w-6xl flex-col justify-center px-6 pb-20 pt-10 sm:px-10"
        >
          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.24em] text-[#68732e]">
            Portfolio créatif
          </p>
          <h1 className="max-w-5xl text-6xl font-semibold leading-[0.95] tracking-[-0.055em] sm:text-7xl lg:text-[108px]">
            Benjamin
            <br />
            Brahovic
          </h1>

          <div className="mt-10 flex flex-col justify-between gap-8 border-t border-[#171713]/15 pt-6 sm:flex-row sm:items-end">
            <p className="max-w-xl text-lg leading-relaxed text-[#171713]/70 sm:text-xl">
              Création d’expériences digitales claires, utiles et durables —
              du premier concept jusqu’au produit final.
            </p>
            <div className="flex flex-wrap gap-2">
              {services.map((service) => (
                <span
                  key={service}
                  className="rounded-full border border-[#171713]/15 bg-white/50 px-4 py-2 text-sm"
                >
                  {service}
                </span>
              ))}
            </div>
          </div>

          <div id="apropos" className="mt-16 grid gap-6 sm:grid-cols-3">
            {["Pensée", "Design", "Code"].map((item, index) => (
              <article
                key={item}
                className="rounded-[28px] border border-[#171713]/10 bg-white/55 p-6 backdrop-blur-sm"
              >
                <span className="text-sm text-[#68732e]">0{index + 1}</span>
                <h2 className="mt-12 text-2xl font-semibold">{item}</h2>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
