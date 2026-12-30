import {notFound} from "next/navigation";

/** Any other address: shows not-found.tsx, inside the layout of its language. */
export default function Missing() {
  notFound();
}
