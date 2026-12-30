import {createNavigation} from "next-intl/navigation";
import {routing} from "./routing";

/** The links of Next.js, which put the language of the page in the address by themselves. */
export const {Link, usePathname, useRouter} = createNavigation(routing);
