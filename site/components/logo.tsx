import {file} from "@/lib/site";

/** The logo for the colours around it, light or dark. */
export function Logo() {
  return (
    <>
      <img
        className="on-light h-5.5 w-auto max-w-none"
        src={file("/logo-light.webp")}
        width={300}
        height={62}
        alt=""
      />
      <img
        className="on-dark h-5.5 w-auto max-w-none"
        src={file("/logo-dark.webp")}
        width={300}
        height={62}
        alt=""
      />
    </>
  );
}
