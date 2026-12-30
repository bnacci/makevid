"use client";

import {useTranslations} from "next-intl";
import {ArrowLink, container} from "@/components/section";
import {route} from "@/lib/routes.generated";

export default function NotFound() {
  const t = useTranslations("missing");
  return (
    <div className={`${container} pt-44 pb-52`}>
      <h1 className="headline mb-8 text-[clamp(2.6rem,6vw,4.75rem)]">{t("title")}</h1>
      <ArrowLink variant="default" href={route("home")}>
        {t("back")}
      </ArrowLink>
    </div>
  );
}
