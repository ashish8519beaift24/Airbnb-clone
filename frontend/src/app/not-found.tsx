import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearchBar={false} />
      <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[#FF385C]">
          404 Error
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#222222] dark:text-white">
          We can&apos;t seem to find the page you&apos;re looking for.
        </h1>
        <p className="mt-4 text-base text-[#717171] dark:text-neutral-400">
          Here are some helpful links instead: browse amazing stays, check your upcoming trips, or host your own home.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/">
            <Button variant="primary">Explore stays</Button>
          </Link>
          <Link href="/trips">
            <Button variant="outline">My Trips</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
