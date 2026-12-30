"use client";

import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import {route} from "@/lib/routes.generated";

export default function NotFound() {
  const t = useTranslations("missing");
  return (
    <div className="page missing">
      <h1>{t("title")}</h1>
      <Link className="link" href={route("home")}>
        {t("back")}
      </Link>
    </div>
  );
}
