"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {words} from "@/lib/words";

export default function NotFound() {
  const lang = usePathname().startsWith("/pt-BR") ? "pt-BR" : "en";
  const {title, back} = words[lang].missing;
  return (
    <div className="page missing">
      <h1>{title}</h1>
      <Link className="link" href={`/${lang}`}>
        {back}
      </Link>
    </div>
  );
}
